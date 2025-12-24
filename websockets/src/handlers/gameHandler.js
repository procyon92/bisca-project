import { 
  createGame, 
  getGames, 
  joinGame, 
  playCard, 
  resolveTrick, 
  removeGame 
} from "../game/engine.js"; 
import { getBotMove } from "../game/bot.js";
import { getUser } from "./connectionHandler.js"; 

/**
 * Função auxiliar para gerir o turno do Bot.
 * Verifica se é a vez do Bot e, se for, executa a jogada após um delay.
 */
const handleBotTurn = (io, gameId) => {
  // Obter o estado mais recente do jogo
  const games = getGames();
  const game = games.find(g => g.id === gameId);

  // Validações básicas
  if (!game || game.status !== "Playing") return;

  // Verifica se o jogador atual é o Bot (Bot é sempre o player2 no single player)
  // Assumimos que o Bot tem um ID específico ou verificamos se user.isBot existe
  const isBotTurn = game.player2.isBot && game.turnPlayerId === game.player2.id;

  if (isBotTurn) {
    // Delay de 1.5s para simular "pensamento" e permitir que o humano veja a jogada anterior
    setTimeout(() => {
      const botCard = getBotMove(game); // Calcula a melhor jogada [cite: 97]
      
      // Executa a jogada do Bot (usa o ID do bot)
      const result = playCard(game.id, game.player2.id, botCard);

      if (result && result.game) {
        // Notifica o cliente (Humano) da jogada do Bot
        io.to(`game-${game.id}`).emit("game-update", result.game);
        
        // Verifica se a vaza terminou (2 cartas na mesa) após a jogada do Bot
        checkTrickResolution(io, result.game);
      }
    }, 1500);
  }
};

/**
 * Função auxiliar para verificar e resolver a vaza (Trick).
 * Centraliza a lógica de delay visual de 2 segundos.
 */
const checkTrickResolution = (io, game) => {
  if (game.table.length === 2) {
    // Vaza completa: aguarda 2s para os jogadores verem quem ganhou
    setTimeout(() => {
      const updatedGame = resolveTrick(game.id); // Resolve pontos e vencedor [cite: 27]
      
      if (updatedGame) {
        io.to(`game-${updatedGame.id}`).emit("game-update", updatedGame);
        
        // Se o jogo não acabou, verifica de quem é a próxima vez (pode ser o Bot a jogar carta de saída)
        if (updatedGame.status === 'Playing') {
          handleBotTurn(io, updatedGame.id);
        }
      }
    }, 2000); 
  } else {
    // Vaza não acabou (só 1 carta): verifica se o próximo a jogar é o Bot
    handleBotTurn(io, game.id);
  }
};

/**
 * Manipulador Principal de Eventos de Jogo (Socket.IO)
 */
export const handleGameEvents = (io, socket) => {

  // --- LIST GAMES ---
  socket.on("get-games", () => {
    socket.emit("games", getGames());
  });

  // --- CREATE GAME ---
  socket.on("create-game", (options) => {
    const user = getUser(socket.id);
    if (!user) return;

    // Validar tipo de jogo (Bisca de 3 ou 9) 
    const gameType = options.type === '9' ? '9' : '3'; 
    const mode = options.mode || 'multiplayer'; // 'single' ou 'multiplayer'

    const game = createGame(gameType, user);
    
    socket.join(`game-${game.id}`);

    // Se for Single Player, adiciona o Bot imediatamente [cite: 93]
    if (mode === 'single') {
      const botUser = { id: `bot-${Date.now()}`, name: "Bot", isBot: true };
      joinGame(game.id, botUser);
      // O joinGame já define o status como Playing e inicia o timer
    }
    
    // Atualiza a lista no Lobby (para outros verem)
    io.emit("games", getGames());
    
    // Confirma criação ao dono
    socket.emit("game-created", game);

    // Se for Single Player, o jogo começa já. Se o Bot tiver de jogar primeiro (não-dealer), dispara lógica
    if (mode === 'single') {
        io.to(`game-${game.id}`).emit("game-start", game);
        handleBotTurn(io, game.id);
    }
  });

  // --- JOIN GAME (Multiplayer) ---
  socket.on("join-game", async (gameID) => {
    const user = getUser(socket.id);
    if (!user) return;

    const game = joinGame(gameID, user);
    if (game) {
      await socket.join(`game-${game.id}`);
      
      io.emit("games", getGames()); // Atualiza lista do lobby (jogo cheio/a decorrer)
      
      // Notifica jogadores que o jogo começou
      io.to(`game-${game.id}`).emit("game-start", game);
      
      // Nota: O timer de 20s [cite: 100] é iniciado automaticamente pelo 'joinGame' no engine.js
    }
  });

  // --- PLAY CARD ---
  socket.on("play-card", (gameID, card) => {
    const user = getUser(socket.id);
    if (!user) return;

    // 1. Processar a jogada no Motor
    const result = playCard(gameID, user.id, card);
    
    if (result && result.game) {
      const { game, valid, message } = result;
      
      if (!valid) {
        // Opcional: Enviar erro ao cliente se jogada inválida (ex: não assistiu)
        socket.emit("game-error", message || "Jogada inválida");
        return; 
      }

      // Nota: O timer é reiniciado/pausado automaticamente pelo 'playCard' no engine.js

      // 2. Atualizar estado para todos os clientes na sala
      io.to(`game-${game.id}`).emit("game-update", game);

      // 3. Verificar resolução da vaza ou turno do Bot
      checkTrickResolution(io, game);
    }
  });

  // --- CANCEL GAME ---
  socket.on("cancel-game", (gameID) => {
    const user = getUser(socket.id);
    if (!user) return;

    const games = getGames();
    const game = games.find((g) => g.id === gameID);

    // Apenas o criador pode cancelar, e apenas se ainda estiver "Pending"
    if (game && game.player1.id === user.id && game.status === 'Pending') {
      if (removeGame(gameID)) {
        io.emit("games", getGames()); // Atualiza lista para todos
      }
    }
  });
};