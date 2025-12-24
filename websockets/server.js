import { createServer } from "http";
import { Server } from "socket.io";

// Importar os Handlers (Gestores de Eventos)
import { handleConnection } from "./src/handlers/connectionHandler.js";
import { handleGameEvents } from "./src/handlers/gameHandler.js";

// 1. Configurar Servidor HTTP (com Health Check básico)
const httpServer = createServer((req, res) => {
  // Resposta simples para verificar se o servidor está online via browser
  if (req.url === "/") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("Bisca Game Socket Server is Running! 🚀");
  }
});

// 2. Configurar Servidor Socket.IO
const io = new Server(httpServer, {
  cors: {
    // Permite conexões de qualquer origem (necessário para o Vue.js em dev)
    origin: "*", 
    methods: ["GET", "POST"],
    credentials: true,
  },
  // allowEIO3: true // Descomentar se houver problemas com clientes muito antigos
});

// 3. Inicializar Lógica de WebSockets
io.on("connection", (socket) => {
  console.log(`⚡ Cliente conectado: ${socket.id}`);

  // Ligar o gestor de conexões (Join, Disconnect, User State)
  handleConnection(io, socket);

  // Ligar o gestor de jogo (Create, Play, Cancel, Bot)
  handleGameEvents(io, socket);
});

// 4. Iniciar Servidor
const PORT = process.env.PORT || 8080;
httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Servidor Socket.IO a correr na porta ${PORT}`);
  console.log(`👉 Aceda a http://localhost:${PORT} para verificar o estado.`);
});