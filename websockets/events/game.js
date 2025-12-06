import { getUser } from "../state/connection.js";
import { createGame, getGames, joinGame, playCard } from "../state/game.js"

export const handleGameEvents = (io, socket) => {
  // Pedir lista de jogos
  socket.on("get-games", () => {
    socket.emit("games", getGames());
  });

  // Criar um novo jogo
  socket.on("create-game", (difficulty) => {
    const user = getUser(socket.id);
    if (!user) return; // Segurança: só users autenticados podem criar jogos

    const game = createGame(difficulty, user);

    // O criador do jogo entra na sala do jogo
    socket.join(`game-${game.id}`);

    console.log(
      `[Game] Game #${game.id} created by ${user.name} (${difficulty})`
    );

    // Avisa TODA A GENTE (para mostrar o novo jogo no lobby)
    io.emit("games", getGames());

    // Avisa o criador que o jogo foi criado com sucesso
    socket.emit("game-created", game);
  });

  // Entrar num jogo existente
  socket.on("join-game", async (gameID) => {
    const user = getUser(socket.id);
    if (!user) return;

    const game = joinGame(gameID, user);

    if (game) {
      // NOTA: Adicionei 'await' aqui para garantir que ele entra ANTES de enviar mensagem
      await socket.join(`game-${game.id}`);

      console.log(`[Game] User ${user.name} joined Game #${game.id}`);

      // 1. Avisa TODA A GENTE (para atualizar o lobby e mostrar que o jogo já não está "pending")
      io.emit("games", getGames());

      // 2. Avisa OS DOIS JOGADORES que o jogo começou
      // O .in() garante que envia para todos na sala, incluindo quem acabou de entrar
      io.to(`game-${game.id}`).emit("game-start", game);
    }
  });
  socket.on("play-card", (gameID, card) => {
    const user = getUser(socket.id);
    if (!user) return;

    // Tenta executar a jogada no estado
    const game = playCard(gameID, user.id, card);

    if (game) {
      // Se a jogada foi válida, envia o jogo atualizado para a sala
      io.to(`game-${game.id}`).emit("game-update", game);
    }
  });
};
