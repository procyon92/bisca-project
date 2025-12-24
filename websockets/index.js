import { createServer } from "http";
import { Server } from "socket.io";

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

  // Evento para entrar no Lobby (sem lógica complexa por agora)
  socket.on("join-game", (gameId) => {
    console.log(`Jogador quer entrar no jogo ${gameId}`);
    socket.join(`game-${gameId}`);
    io.to(`game-${gameId}`).emit("game-start", {
      id: gameId,
      status: "Playing",
    });
  });

  // Evento para criar jogo
  socket.on("create-game", (game) => {
    // PROTEÇÃO: Se 'game' for nulo ou indefinido, paramos aqui.
    if (!game) {
      console.error("⚠️ ERRO: Recebi um pedido 'create-game' sem dados!");
      return;
    }

    console.log(`✨ Jogo criado recebido: ${game.id}`);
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
