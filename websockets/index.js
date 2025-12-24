import { createServer } from "http";
import { Server } from "socket.io";
import { initGame, getGame, removeGame, handlePlayCard } from "./gameEngine.js";

const httpServer = createServer();

const io = new Server(httpServer, {
  // Configuração CORS permissiva para desenvolvimento
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
    credentials: true,
  },
  // Permitir conexões EIO3 e EIO4 (compatibilidade)
  allowEIO3: true,
});

io.on("connection", (socket) => {
  console.log(`⚡ Cliente conectado: ${socket.id}`);

  // Evento para entrar no jogo (Player 2 entra)
  socket.on("join-game", (gameId) => {
    console.log(`Jogador ${socket.id} quer entrar no jogo ${gameId}`);

    const roomName = `game-${gameId}`;
    socket.join(roomName);
  });

  // Iniciar Jogo Real (Start Game)
  socket.on("start-game-engine", ({ gameId, p1Id, p2Id }) => {
    console.log(
      `🚀 A iniciar motor de jogo para #${gameId} (P1:${p1Id} vs P2:${p2Id})`
    );

    const gameState = initGame(gameId, p1Id, p2Id);

    // Envia o estado inicial para a sala
    io.to(`game-${gameId}`).emit("game-start", gameState);
  });

  // Evento: Jogador jogou uma carta
  socket.on("play-card", ({ gameId, userId, card }) => {
    console.log(
      `🃏 Jogada no G:${gameId} U:${userId} -> ${card.rank} ${card.suit}`
    );

    const updatedGame = handlePlayCard(gameId, userId, card);

    if (updatedGame.error) {
      console.error("🚫 Jogada inválida:", updatedGame.error);
      return;
    }

    // 1. Envia atualização normal (Mesa, Mãos, Pontos)
    io.to(`game-${gameId}`).emit("game-update", updatedGame);

    // 2. SE O JOGO ACABOU, ENVIA O EVENTO FINAL
    if (updatedGame.status === "Ended") {
      console.log(
        `🏁 Jogo ${gameId} terminou! Vencedor: ${updatedGame.winner}`
      );

      io.to(`game-${gameId}`).emit("game-ended", {
        winnerId: updatedGame.winner,
        p1Points: updatedGame.player1_points,
        p2Points: updatedGame.player2_points,
      });

      // (Opcional) Remove o jogo da memória passados 10 minutos
      setTimeout(() => removeGame(gameId), 600000);
    }
  });

  // Evento para criar jogo
  socket.on("create-game", (game) => {
    if (!game) return;

    console.log(`✨ Jogo criado: ${game.id}`);

    // CRUCIAL: O Criador entra logo na sala "game-ID"
    socket.join(`game-${game.id}`);

    // Avisa toda a gente que há um jogo novo na lista
    socket.broadcast.emit("game-created", game);
  });

  socket.on("disconnect", () => {
    console.log(`❌ Cliente desconectado: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 8080;
httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(
    `🚀 Servidor Socket.IO a correr na porta ${PORT} e a aceitar conexões externas!`
  );
});
