import { Server } from "socket.io";
import { handleConnectionEvents } from "./events/connection.js";
import { handleGameEvents } from "./events/game.js";

const PORT = 3000;

const io = new Server(PORT, {
  cors: {
    // Permite pedidos vindos do Frontend (Vite)
    // Se o teu link no browser for diferente (ex: 5174), muda aqui também!
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
    methods: ["GET", "POST"]
  }
});

console.log(`Socket.IO Server running on port ${PORT}`);

io.on("connection", (socket) => {
  handleConnectionEvents(io, socket);
  handleGameEvents(io, socket);
});