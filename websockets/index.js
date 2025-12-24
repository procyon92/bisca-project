import { createServer } from "http";
import { Server } from "socket.io";
import { initGame, getGame, removeGame } from "./gameEngine.js";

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

    // Tenta obter os clientes na sala para saber quem são os IDs
    // (Nota: Numa app real, devias guardar o ID do user no socket.data ao conectar)
    // Aqui vamos assumir que o frontend enviou os IDs na criação,
    // mas como o socket é "burro", vamos iniciar o jogo com dados fictícios de IDs se não tivermos
    // O ideal é passar os userIDs no pedido de join ou create.

    // SOLUÇÃO SIMPLES AGORA:
    // Vamos inicializar o jogo. O problema é que precisamos dos IDs REAIS dos users (Laravel IDs)
    // para saber de quem é a vez.

    // Vamos assumir que o "game" que vem do create-game já guardou o P1.
    // E precisamos do P2.

    // Para facilitar, vamos enviar um evento "start-game-request" do frontend com os IDs
    // OU inicializamos aqui e depois atualizamos.
  });

  // 🔥 NOVO EVENTO: Iniciar Jogo Real (Start Game)
  // O Frontend vai chamar isto quando tiver os dois jogadores confirmados
  socket.on("start-game-engine", ({ gameId, p1Id, p2Id }) => {
    console.log(
      `🚀 A iniciar motor de jogo para #${gameId} (P1:${p1Id} vs P2:${p2Id})`
    );

    const gameState = initGame(gameId, p1Id, p2Id);

    // Envia o estado inicial para a sala
    io.to(`game-${gameId}`).emit("game-start", gameState);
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
