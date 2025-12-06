import { Server } from "socket.io";
import { handleConnectionEvents } from "./events/connection.js";
import { handleGameEvents } from "./events/game.js";

const PORT = 3000;

const io = new Server(PORT, {
  cors: {
    origin: "*", // Permite ligações de qualquer lado (do nosso Vue)
    methods: ["GET", "POST"],
  },
});

console.log(`Socket.IO Server running on port ${PORT}`);

io.on("connection", (socket) => {
  // Lidar com eventos de conexão/desconexão
  handleConnectionEvents(io, socket);
  handleGameEvents(io, socket);
});
