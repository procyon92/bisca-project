import axios from "axios";
import {
  createGame,
  getGames,
  joinGame,
  playCard,
  resolveTrick,
  removeGame,
  handleGameTimeout,
  startNextRound,
} from "../game/engine.js";
import { getBotMove } from "../game/bot.js";
import { getUser } from "./connectionHandler.js";
import { setGameTimeout } from "../utils/timer.js";

const API_URL = process.env.VITE_API_URL || "http://localhost:8000/api";

const getAuthHeaders = (socketOrToken) => {
  const token = typeof socketOrToken === 'string' 
    ? socketOrToken 
    : socketOrToken.handshake.auth?.token;

  return {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  };
};

// --- G4: Gravar Resultados na API ---
const storeGameResults = async (socketOrToken, game) => {
  try {
    if (game.mode === "single") return;
    if (!game.api_id) return;
    if (game.api_completed) return;

    const payload = {
      winner_id: game.winner === "Draw" ? null : game.winner,
      player1_points: game.player1_points || 0,
      player2_points: game.player2_points || 0,
      player1_marks: game.player1_marks || 0,
      player2_marks: game.player2_marks || 0,
      end_reason: game.endReason || "Normal",
    };

    const response = await axios.post(
      `${API_URL}/games/${game.api_id}/complete`,
      payload,
      getAuthHeaders(socketOrToken)
    );

    if (response.status === 200 || response.status === 201) {
        game.api_completed = true;
    }
  } catch (error) {
    console.error(`[API G4 ERROR]`, error.response?.data || error.message);
  }
};

// --- G3: Resolução de Desistência / Timeout ---
const performResignation = async (io, game, loserId) => {
    const winnerId = String(loserId) === String(game.player1.id)
        ? game.player2.id
        : game.player1.id;

    game.winner = winnerId;
    game.status = "Ended";
    game.endReason = "Resignation/Timeout"; 

    if (String(winnerId) === String(game.player1.id)) {
        game.player1_points = 120;
        game.player2_points = 0;
    } else {
        game.player2_points = 120;
        game.player1_points = 0;
    }

    if (game.isMatch) {
        if (String(winnerId) === String(game.player1.id)) {
            game.player1_marks = 4;
        } else {
            game.player2_marks = 4;
        }
    }

    io.to(`game-${game.id}`).emit("game-over", game);
    
    const tokenToUse = game.systemToken; 
    await storeGameResults(tokenToUse, game);

    setTimeout(() => {
        removeGame(game.id);
        const lobbyGames = getGames().filter(g => g.status === "Pending" && g.mode !== "single");
        io.emit("games", lobbyGames);
    }, 1000);
};

// --- HELPER CRÍTICO ---
const attachTimeoutLogic = (game, io) => {
    game.onTimeout = (gId, turnPlayerId) => {
        console.log(`⚡ [HANDLER] Timeout recebido no jogo ${gId}. A penalizar ${turnPlayerId}`);
        performResignation(io, game, turnPlayerId);
    };
};
// ----------------------

// Lógica do Bot (IA)
const processBotTurn = (io, socket, gameId) => {
  setTimeout(() => {
    const currentGame = getGames().find((g) => g.id === gameId);
    if (!currentGame || currentGame.status !== "Playing" || String(currentGame.turnPlayerId) !== "bot") return;

    const botViewOfGame = {
      ...currentGame,
      player2Hand: currentGame.player2Hand,
      trumpSuit: currentGame.trumpSuit,
      table: currentGame.table,
      deck: currentGame.deck,
    };

    const cardToPlay = getBotMove(botViewOfGame);
    
    if (cardToPlay) {
      const result = playCard(currentGame.id, currentGame.player2.id, cardToPlay.id);
      if (result.valid) {
        io.to(`game-${currentGame.id}`).emit("game-update", result.game);
        checkTrickResolution(io, socket, result.game);
      }
    }
  }, 1500);
};

// Verifica se a vaza terminou e resolve
const checkTrickResolution = (io, socket, game) => {
  if (game.table.length === 2) {
    setTimeout(async () => {
      const updatedGame = resolveTrick(game.id); 
      if (!updatedGame) return;

      io.to(`game-${updatedGame.id}`).emit("game-update", updatedGame);

      if (updatedGame.status === "Ended") {
        io.to(`game-${updatedGame.id}`).emit("game-over", updatedGame);
        await storeGameResults(socket, updatedGame);
        setTimeout(() => {
          removeGame(updatedGame.id);
          io.emit("games", getGames().filter(g => g.status === "Pending" && g.mode !== "single"));
        }, 5000);

      } else if (updatedGame.status === "RoundEnded") {
        setTimeout(() => {
          const nextRoundGame = startNextRound(updatedGame.id);
          io.to(`game-${nextRoundGame.id}`).emit("game-update", nextRoundGame);
          
          if (String(nextRoundGame.turnPlayerId) === "bot") {
            processBotTurn(io, socket, nextRoundGame.id);
          }
        }, 3000);

      } else {
        if (String(updatedGame.turnPlayerId) === "bot") {
          processBotTurn(io, socket, updatedGame.id);
        }
      }
    }, 2000);
  }
};

const emitLobbyUpdate = (io) => {
  const lobbyGames = getGames().filter(g => g.status === "Pending" && g.mode !== "single");
  io.emit("games", lobbyGames);
};

export const handleGameEvents = (io, socket) => {
  socket.on("get-games", () => emitLobbyUpdate(io));

  socket.on("create-game", (options) => {
    let user = getUser(socket.id);
    if (!user && options.mode !== "single") return socket.emit("game-error", "Não autenticado.");

    const game = createGame(
      options.type,
      user || { id: `anon-${socket.id}`, nickname: "Convidado" },
      options.mode || "multi",
      options.isMatch ? options.stake : 2,
      !!options.isMatch
    );

    if (socket.handshake.auth?.token) {
        game.systemToken = socket.handshake.auth.token;
    }

    socket.join(`game-${game.id}`);

    if (game.mode === "single") {
      // 1. Singleplayer: NÃO injetamos attachTimeoutLogic
      joinGame(game.id, { id: "bot", nickname: "BiscaBot", isBot: true });
      io.to(`game-${game.id}`).emit("game-start", game);
      
      if (String(game.turnPlayerId) === "bot") {
          processBotTurn(io, socket, game.id);
      }
      // O timer não arranca porque checkAndStartTimer bloqueia 'single'
    } else {
      // 2. Multiplayer: Injeção de Segurança
      attachTimeoutLogic(game, io); 

      emitLobbyUpdate(io);
      socket.emit("game-created", game);
    }
  });

  socket.on("join-game", async (gameID) => { // Adicionado async para a chamada à API
    const user = getUser(socket.id);
    const game = getGames().find((g) => g.id === gameID);

    // Bloqueios de segurança
    if (!game || user?.type === "A") {
      return socket.emit("game-error", "Ação inválida ou utilizador não autorizado.");
    }

    if (game.player1.id === user.id) {
      return socket.emit("game-error", "Não podes jogar contra ti próprio.");
    }

    // 1. Executa a lógica de entrada no motor de jogo (engine.js)
    const updatedGame = joinGame(gameID, user);

    if (updatedGame) {
      socket.join(`game-${updatedGame.id}`);
      
      // Multiplayer: Injetar lógica de timeout para o novo jogador
      attachTimeoutLogic(updatedGame, io);

      // Notificar o Lobby que este jogo já não está pendente
      emitLobbyUpdate(io);

      // --- LÓGICA DE TRANSIÇÃO E COBRANÇA ---

      if (updatedGame.isMatch) {
        // CASO MATCH: Vai para o Setup (negociar stake) e aguarda "Ready" manual
        updatedGame.status = "Setup";
        updatedGame.stakeTurnPlayerId = user.id;
        io.to(`game-${updatedGame.id}`).emit("game-start", updatedGame);
      } 
      else {
        // CASO STANDALONE MULTIPLAYER: Inicia e cobra moedas AUTOMATICAMENTE
        try {
          // Forçamos os readyPlayers para avançar sem intervenção do utilizador
          if (!updatedGame.readyPlayers) updatedGame.readyPlayers = new Set();
          updatedGame.readyPlayers.add(String(updatedGame.player1.id));
          updatedGame.readyPlayers.add(String(updatedGame.player2.id));

          // Chamada à API para descontar as 2 moedas a cada um (conforme definido no GameController)
          const payload = {
            player1_id: updatedGame.player1.id,
            player2_id: updatedGame.player2.id,
            type: String(updatedGame.type),
            stake: 2, // Fixo para standalone
            is_match: 0,
            mode: 'multi'
          };

          const token = updatedGame.systemToken || socket.handshake.auth?.token;

          const response = await axios.post(
            `${API_URL}/games/init`, 
            payload, 
            getAuthHeaders(token)
          );

          // Guardar IDs da API para o histórico final
          updatedGame.api_id = response.data.id;
          
          // Iniciar o jogo
          updatedGame.status = "Playing";
          io.to(`game-${updatedGame.id}`).emit("game-start", updatedGame);
          
          // Iniciar timer de turno
          setGameTimeout(updatedGame, handleGameTimeout);

          console.log(`✅ Standalone Multiplayer iniciado e cobrado (ID: ${updatedGame.api_id})`);

        } catch (error) {
          console.error("❌ Erro ao iniciar Standalone na API:", error.response?.data || error.message);
          
          // Se falhar (ex: falta de moedas), removemos o jogador e cancelamos o início
          updatedGame.player2 = null;
          updatedGame.status = "Pending";
          socket.leave(`game-${updatedGame.id}`);
          
          io.to(`game-${updatedGame.id}`).emit("game-error", "Saldo insuficiente para iniciar o jogo.");
          emitLobbyUpdate(io);
        }
      }
    }
  });

  // ... (propose-stake, answer-stake-proposal mantêm-se iguais) ...
  socket.on("propose-stake", ({ gameId, amount }) => {
    const game = getGames().find((g) => g.id === gameId);
    const user = getUser(socket.id);
    if (game && game.status === "Setup" && String(game.stakeTurnPlayerId) === String(user.id)) {
      game.pendingStake = amount;
      game.stakeTurnPlayerId = String(user.id) === String(game.player1.id) ? game.player2.id : game.player1.id;
      io.to(`game-${gameId}`).emit("game-update", game);
      socket.broadcast.to(`game-${gameId}`).emit("stake-proposal", { amount, proposer: user.nickname });
    }
  });

  socket.on("answer-stake-proposal", ({ gameId, accepted }) => {
    const game = getGames().find((g) => g.id === gameId);
    const user = getUser(socket.id);
    if (game && game.status === "Setup") {
      if (accepted && game.pendingStake) game.stake = game.pendingStake;
      game.pendingStake = null;
      game.stakeTurnPlayerId = user.id;
      io.to(`game-${gameId}`).emit("game-update", game);
    }
  });

  // gameHandler.js

socket.on("player-ready", async ({ gameId }) => {
    const game = getGames().find((g) => g.id === gameId);
    if (!game) return;

    // Adiciona o jogador à lista de prontos
    if (!game.readyPlayers) game.readyPlayers = new Set();
    game.readyPlayers.add(String(getUser(socket.id).id));

    // Se ambos estiverem prontos e for Multiplayer
    if (game.readyPlayers.size >= 2 && game.mode === "multi") {
        
        // Só chamamos a API se o jogo ainda não tiver um api_id (evita cobranças duplas)
        if (!game.api_id) {
            try {
                // Preparamos os dados para o Laravel
                const payload = {
                    player1_id: game.player1.id,
                    player2_id: game.player2.id,
                    type: String(game.type),    // 3 ou 40 (ou 9)
                    stake: game.stake,          // 2 para Standalone, >=3 para Match
                    is_match: game.isMatch ? 1 : 0,
                    mode: 'multi'
                };

                // Usamos o token do criador do jogo
                const token = game.systemToken || socket.handshake.auth?.token;

                // CHAMADA À API (POST /api/games/init)
                const response = await axios.post(
                    `${API_URL}/games/init`, 
                    payload, 
                    { headers: { Authorization: `Bearer ${token}` } }
                );

                // O Laravel responde com o ID do Jogo (e o ID da Match se for o caso)
                game.api_id = response.data.id;
                if (response.data.match_id) {
                    game.match_id = response.data.match_id;
                }

                console.log(`✅ Jogo ${game.isMatch ? 'Match' : 'Standalone'} registado. ID: ${game.api_id}`);

            } catch (error) {
                // Se o Laravel der erro (ex: Saldo Insuficiente)
                console.error("❌ Erro no Laravel:", error.response?.data);
                
                io.to(`game-${gameId}`).emit("game-error", "Saldo insuficiente para iniciar o jogo.");
                game.readyPlayers.clear(); // Força os jogadores a clicarem Ready de novo ou saírem
                return; 
            }
        }

        // Se a API correu bem, mudamos o status para começar a jogar
        game.status = "Playing";
        io.to(`game-${gameId}`).emit("game-update", game);
        
        // Ativa o timer de turno (só para multiplayer)
        setGameTimeout(game, handleGameTimeout);
    }
});

  socket.on("play-card", (payload) => {
    const user = getUser(socket.id);
    const { game, valid, error } = playCard(payload.gameId, user.id, payload.cardId);
    if (!valid) return socket.emit("game-error", error);

    io.to(`game-${game.id}`).emit("game-update", game);
    checkTrickResolution(io, socket, game);

    if (game.table.length < 2 && String(game.turnPlayerId) === "bot") {
      processBotTurn(io, socket, game.id);
    }
  });

  socket.on("cancel-game", (gameId) => {
    const game = getGames().find((g) => g.id === gameId);
    if (game && (game.status === "Pending" || game.status === "Setup")) {
      removeGame(gameId);
      emitLobbyUpdate(io);
    }
  });

  socket.on("resign-game", (gameID) => {
    const user = getUser(socket.id);
    const game = getGames().find((g) => g.id === gameID);
    if (game) {
        performResignation(io, game, user.id); 
    }
  });
};