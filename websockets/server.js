import { createServer } from "http";
import { Server } from "socket.io";
import dotenv from "dotenv";

// Carregar variáveis de ambiente (.env)
dotenv.config();

// Importar os Handlers (Gestores de Eventos)
import { handleConnection } from "./src/handlers/connectionHandler.js";
import { handleGameEvents } from "./src/handlers/gameHandler.js";

/**
 * 1. Configuração do Servidor HTTP
 * Inclui um Health Check mais robusto para monitorização.
 */
const httpServer = createServer((req, res) => {
    if (req.url === "/health" || req.url === "/") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ 
            status: "online", 
            service: "Bisca Socket Server",
            timestamp: new Date().toISOString()
        }));
        return;
    }
    
    res.writeHead(404);
    res.end();
});

/**
 * 2. Configuração do Socket.IO
 * Adicionada configuração de CORS via variável de ambiente para produção.
 */
const io = new Server(httpServer, {
    cors: {
        origin: process.env.CLIENT_URL || "*", // Segurança: Em produção, limita ao URL do Vue
        methods: ["GET", "POST"],
        credentials: true,
    },
    pingTimeout: 60000, // Tempo de espera para detetar desconexões
    pingInterval: 25000
});

/**
 * 3. Gestão Global de Eventos e Middleware
 */
io.on("connection", (socket) => {
    // Log detalhado para debug (pode ser desativado em produção)
    const clientIp = socket.handshake.address;
    console.log(`[CONN] ⚡ Cliente: ${socket.id} | IP: ${clientIp}`);

    // Inicializar os Handlers
    try {
        handleConnection(io, socket);
        handleGameEvents(io, socket);
    } catch (error) {
        console.error(`[ERR] Falha ao inicializar handlers para ${socket.id}:`, error);
        socket.disconnect();
    }

    // Gestão de erros no socket
    socket.on("error", (err) => {
        console.error(`[ERR] Socket Error (${socket.id}):`, err.message);
    });
});

/**
 * 4. Inicialização do Servidor
 */
const PORT = process.env.SOCKET_PORT || 8080;
const HOST = "0.0.0.0";

httpServer.listen(PORT, HOST, () => {
    console.log("--------------------------------------------------");
    console.log(`🚀 Bisca Server Running on: http://localhost:${PORT}`);
    console.log(`📡 CORS Origin: ${process.env.CLIENT_URL || "*"}`);
    console.log("--------------------------------------------------");
});

// Tratamento de fecho gracioso (Graceful Shutdown)
process.on("SIGTERM", () => {
    console.log("SIGTERM recebido. A fechar servidor Socket.IO...");
    io.close(() => {
        httpServer.close(() => {
            console.log("Servidor encerrado.");
            process.exit(0);
        });
    });
});