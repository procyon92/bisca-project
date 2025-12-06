import { getUser } from "../state/connection.js";
import {
  createGame,
  getGames,
  joinGame,
  playCard,
  resolveTrick,
  removeGame,
} from "../state/game.js";

export const handleGameEvents = (io, socket) => {
  socket.on("get-games", () => {
    socket.emit("games", getGames());
  });

  socket.on("create-game", (difficulty) => {
    const user = getUser(socket.id);
    if (!user) return;
    const game = createGame(difficulty, user);
    socket.join(`game-${game.id}`);
    io.emit("games", getGames());
    socket.emit("game-created", game);
  });

  socket.on("join-game", async (gameID) => {
    const user = getUser(socket.id);
    if (!user) return;
    const game = joinGame(gameID, user);
    if (game) {
      await socket.join(`game-${game.id}`);
      io.emit("games", getGames());
      io.to(`game-${game.id}`).emit("game-start", game);
    }
  });

  socket.on("play-card", (gameID, card) => {
    const user = getUser(socket.id);
    if (!user) return;
    const game = playCard(gameID, user.id, card);
    if (game) {
      io.to(`game-${game.id}`).emit("game-update", game);
      if (game.table.length === 2) {
        setTimeout(() => {
          const updatedGame = resolveTrick(game.id);
          if (updatedGame)
            io.to(`game-${updatedGame.id}`).emit("game-update", updatedGame);
        }, 2000);
      }
    }
  });

  // --- EVENTO DE CANCELAR ---
  socket.on("cancel-game", (gameID) => {
    const user = getUser(socket.id);
    if (!user) return;
    const game = getGames().find((g) => g.id === gameID);
    // Só o criador cancela
    if (game && game.creator === user.id) {
      if (removeGame(gameID)) {
        io.emit("games", getGames()); // Atualiza lista para todos
      }
    }
  });
};
