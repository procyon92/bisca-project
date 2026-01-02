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

  socket.on("join-game", (gameID) => {
    const user = getUser(socket.id);
    const game = getGames().find((g) => g.id === gameID);
    if (!game || user?.type === "A") return socket.emit("game-error", "Ação inválida.");

    const updatedGame = joinGame(gameID, user);
    if (updatedGame) {
      socket.join(`game-${updatedGame.id}`);
      
      // Multiplayer: Reforçar injeção quando o P2 entra
      attachTimeoutLogic(updatedGame, io);

      emitLobbyUpdate(io);
      if (updatedGame.isMatch) {
        updatedGame.status = "Setup";
        updatedGame.stakeTurnPlayerId = user.id;
      }
      io.to(`game-${updatedGame.id}`).emit("game-start", updatedGame);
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

  socket.on("player-ready", async ({ gameId }) => {
    const game = getGames().find((g) => g.id === gameId);
    if (game) {
      if (!game.readyPlayers) game.readyPlayers = new Set();
      game.readyPlayers.add(String(getUser(socket.id).id));

      if (game.readyPlayers.size >= 2) {
        
        // Multiplayer: Garantia final antes de começar
        attachTimeoutLogic(game, io);

        if (game.mode === "multi" && !game.api_id) {
            try {
                const payload = {
                    player1_id: game.player1.id,
                    player2_id: game.player2.id,
                    type: String(game.type),
                    stake: game.stake,
                    is_match: game.isMatch ? 1 : 0
                };
                const response = await axios.post(`${API_URL}/games/init`, payload, getAuthHeaders(socket));
                game.api_id = response.data.id;
            } catch (error) {
                io.to(`game-${gameId}`).emit("game-error", "Erro ao iniciar jogo (Saldo insuficiente?).");
                game.readyPlayers.clear();
                return; 
            }
        }

        game.status = "Playing";
        io.to(`game-${gameId}`).emit("game-update", game);
        
        // Apenas multiplayer (já garantido pelo engine, mas mal não faz)
        if (game.mode === 'multi') {
            setGameTimeout(game, handleGameTimeout);
        }
      }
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