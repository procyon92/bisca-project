/**
 * Gestão de Conexões e Utilizadores Online.
 */
import { getGames, removeGame, handleGameTimeout } from "../game/engine.js";

const users = new Map();

/**
 * G1: Adiciona o utilizador à memória do servidor.
 * CORREÇÃO: Removemos o Number() forçado para suportar IDs anónimos "anon-..."
 */
export const addUser = (socketId, user) => {
  // Se for um número (utilizador logado), convertemos. 
  // Se for string (anónimo), mantemos como está.
  const processedId = isNaN(user.id) ? user.id : Number(user.id);

  users.set(socketId, {
    id: processedId,
    name: user.name || "Convidado",
    nickname: user.nickname || "Convidado",
    type: user.type, // 'P' para Player, 'A' para Admin, undefined para Anónimo
    isBot: false,
  });
};

export const removeUser = (socketId) => {
  const user = users.get(socketId);
  if (user) {
    users.delete(socketId);
    return user;
  }
  return null;
};

export const getUser = (socketId) => users.get(socketId);
export const getUserCount = () => users.size;

/**
 * Inicializa a gestão de ciclo de vida das conexões.
 */
export const handleConnection = (io, socket) => {
  
  socket.on("join", (user) => {
    if (!user?.id) return;

    // NF1: Verificação de segurança para utilizadores bloqueados
    if (user.blocked) {
      socket.emit("game-error", "A sua conta está bloqueada.");
      return socket.disconnect();
    }

    addUser(socket.id, user);
    
    // Log corrigido para mostrar o ID real (seja string ou número)
    const currentUser = getUser(socket.id);
    console.log(
      `[CONN] Utilizador registado: ${currentUser.nickname} (ID: ${currentUser.id})`
    );

    // Envia lista de jogos atualizada ao entrar
    const lobbyGames = getGames().filter(
      (g) => (g.status === "Pending" || g.status === "PE") && g.mode !== "single"
    );
    socket.emit("games", lobbyGames);
  });

  socket.on("disconnect", (reason) => {
    const user = removeUser(socket.id);

    if (user) {
      console.log(`[CONN] Sessão encerrada para: ${user.nickname}`);

      const allGames = getGames();
      allGames.forEach((game) => {
        // CORREÇÃO: Comparação segura de IDs (String para abranger ambos)
        const isPlayer1 = String(game.player1?.id) === String(user.id);
        const isPlayer2 = String(game.player2?.id) === String(user.id);

        if (isPlayer1 || isPlayer2) {
          if (game.mode === "single" || game.status === "Pending" || game.status === "PE") {
            removeGame(game.id);
          } 
          else if (game.status === "Playing" || game.status === "PL") {
            game.turnPlayerId = user.id; 
            handleGameTimeout(game);
            io.to(`game-${game.id}`).emit("game-over", game);

            setTimeout(() => {
              removeGame(game.id);
            }, 1000);
          }
        }
      });

      io.emit(
        "games",
        getGames().filter((g) => (g.status === "Pending" || g.status === "PE") && g.mode !== "single")
      );
    }
  });
};