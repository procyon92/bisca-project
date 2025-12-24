/**
 * Gestão de Conexões e Utilizadores Online.
 * Este módulo armazena a associação entre o socket.id e os dados do utilizador.
 */

// Mapa para armazenar utilizadores conectados: socket.id -> dados do utilizador
const users = new Map();

// --- STATE MANAGEMENT ---

/**
 * Regista um utilizador associado a um socket.
 * @param {Object} socket - O socket do cliente.
 * @param {Object} user - Dados do utilizador (id, name, nickname, etc).
 */
export const addUser = (socket, user) => {
  users.set(socket.id, user);
};

/**
 * Remove um utilizador quando o socket desconecta.
 * @param {String} socketID - O ID do socket.
 * @returns {Object|undefined} O utilizador removido ou undefined.
 */
export const removeUser = (socketID) => {
  const userToDelete = users.get(socketID);
  users.delete(socketID);
  return userToDelete;
};

/**
 * Obtém os dados do utilizador através do socketID.
 * Usado por outros handlers (ex: gameHandler) para saber quem está a jogar.
 * @param {String} socketID 
 * @returns {Object|undefined}
 */
export const getUser = (socketID) => {
  return users.get(socketID);
};

/**
 * Retorna o número total de conexões ativas.
 */
export const getUserCount = () => {
  return users.size;
};

// --- EVENT HANDLER ---

/**
 * Inicializa os ouvintes de eventos de conexão.
 * @param {Object} io - Instância do servidor Socket.IO.
 * @param {Object} socket - Socket individual conectado.
 */
export const handleConnection = (io, socket) => {
    
    // O cliente envia este evento ao conectar-se (ou reconectar-se)
    socket.on("join", (user) => {
        // Validação básica
        if (!user || !user.id) {
            console.error(`[Connection] Tentativa de join inválida no socket ${socket.id}`);
            return;
        }

        addUser(socket, user);
        
        console.log(`[Connection] User ${user.name} (ID: ${user.id}) joined.`);
        console.log(`[Connection] Total users online: ${getUserCount()}`);
    });

    // O cliente fechou o browser ou perdeu a internet
    socket.on("disconnect", () => {
        const user = removeUser(socket.id);
        
        console.log(`[Connection] Socket disconnected: ${socket.id}`);
        if (user) {
            console.log(`[Connection] User logged out: ${user.name}`);
        }
        
        // Nota: Se o utilizador estiver num jogo ativo, o 'gameHandler' 
        // tratará a lógica de desistência/timeout separadamente,
        // pois o estado do jogo é persistido em memória independentemente do socket.
    });
};