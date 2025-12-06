import { addUser, removeUser, getUserCount } from "../state/connection.js"

export const handleConnectionEvents = (io, socket) => {
    
    // O cliente diz: "Entrei! Sou o utilizador X"
    socket.on("join", (user) => {
        addUser(socket, user)
        console.log(`[Connection] User ${user.name} (ID: ${user.id}) joined.`)
        console.log(`[Connection] Total users online: ${getUserCount()}`)
    })

    // O cliente fechou o browser
    socket.on("disconnect", () => {
        const user = removeUser(socket.id)
        console.log(`[Connection] User disconnected: ${socket.id}`)
        if (user) {
            console.log(`[Connection] It was user: ${user.name}`)
        }
    })
}