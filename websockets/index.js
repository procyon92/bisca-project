import { Server } from "socket.io";
import { handleConnectionEvents } from "./events/connection.js";

const PORT = 3000;

const io = new Server(PORT, {
  cors: {
    origin: "*", // Permite ligações de qualquer lado (do nosso Vue)
    methods: ["GET", "POST"]
  }
});

console.log(`Socket.IO Server running on port ${PORT}`);

io.on("connection", (socket) => {
  // 1. Regista os eventos de conexão (Join/Leave)
  handleConnectionEvents(io, socket);

  // (Mais tarde vamos adicionar aqui handleGameEvents)
});