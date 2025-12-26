import { createServer } from "http";
import { Server } from "socket.io";
// 🔥 CORREÇÃO 1: Adicionado handleResign aos imports
import {
  initGame,
  getGame,
  removeGame,
  handlePlayCard,
  handleResign,
} from "./gameEngine.js";

const httpServer = createServer();

const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
    credentials: true,
  },
  allowEIO3: true,
});

// 🔥 CORREÇÃO 2: callback agora usa game.reason para suportar 'Resignation'
const onGameTimeout = (game) => {
  io.to(`game-${game.id}`).emit("game-ended", {
    winnerId: game.winner,
    p1Points: game.player1_points,
    p2Points: game.player2_points,
    reason: game.reason || "Timeout",
  });
  io.to(`game-${game.id}`).emit("game-update", game);
};

io.on("connection", (socket) => {
  console.log(`⚡ Cliente conectado: ${socket.id}`);

  socket.on("join-game", (gameId) => {
    console.log(`Jogador ${socket.id} entrou na sala game-${gameId}`);
    const roomName = `game-${gameId}`;
    socket.join(roomName);

    // O Map usa chaves numéricas, mas o cliente pode enviar string após F5
    const ongoingGame = getGame(Number(gameId));

    if (ongoingGame) {
      console.log(
        `🔄 A enviar estado atualizado para ${socket.id} (Recuperação F5)`
      );
      socket.emit("game-update", ongoingGame);
    } else {
      console.log(
        `⚠️ Jogo ${gameId} não encontrado em memória durante reconnect.`
      );
    }
  });

  // 🔥 CORREÇÃO 3: Listener para Desistência
  socket.on("resign-game", ({ gameId, userId }) => {
    const result = handleResign(gameId, userId, onGameTimeout);

    if (result && result.error) {
      console.error("Erro ao desistir:", result.error);
    }
  });

  // 🔥 CORREÇÃO 4: Recebe handSize e passa para o initGame
  socket.on("start-game-engine", ({ gameId, p1Id, p2Id, handSize }) => {
    console.log(
      `🚀 A iniciar motor para #${gameId} com ${handSize || 3} cartas`
    );

    let gameState = getGame(gameId);
    if (!gameState) {
      // Se handSize não vier definido, usa 3 como fallback
      const size = handSize ? Number(handSize) : 3;
      gameState = initGame(gameId, p1Id, p2Id, size, onGameTimeout);
    }
    io.to(`game-${gameId}`).emit("game-start", gameState);
  });

  socket.on("play-card", ({ gameId, userId, card }) => {
    const updatedGame = handlePlayCard(gameId, userId, card, onGameTimeout);

    if (updatedGame.error) {
      socket.emit("game-error", updatedGame.error);
      console.error("🚫 Jogada inválida:", updatedGame.error);
      return;
    }

    io.to(`game-${gameId}`).emit("game-update", updatedGame);

    if (updatedGame.status === "Ended" && updatedGame.reason !== "Timeout") {
      console.log(
        `🏁 Jogo ${gameId} terminou! Vencedor: ${updatedGame.winner}`
      );
      io.to(`game-${gameId}`).emit("game-ended", {
        winnerId: updatedGame.winner,
        p1Points: updatedGame.player1_points,
        p2Points: updatedGame.player2_points,
        reason: updatedGame.reason, // 🔥 Envia o motivo correto (Normal, Resignation, etc)
      });
      setTimeout(() => removeGame(gameId), 600000);
    }
  });

  socket.on("create-game", (game) => {
    if (!game) return;
    console.log(`✨ Jogo criado: ${game.id}`);
    socket.join(`game-${game.id}`);
    socket.broadcast.emit("game-created", game);
  });

  socket.on("disconnect", () => {
    console.log(`❌ Cliente desconectado: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 8080;
httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Servidor Socket.IO na porta ${PORT}`);
});