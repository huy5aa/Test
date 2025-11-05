// Main server with Socket.IO and Express
const express = require("express")
const http = require("http")
const socketIO = require("socket.io")
const path = require("path")
const config = require("../common/config")
const encryption = require("../common/encryption")
const adminRoutes = require("./routes/admin")
const logger = require("./utils/logger")
const stats = require("./utils/stats")

const app = express()
const server = http.createServer(app)
const io = socketIO(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"],
    },
})

// Middleware
app.use(express.json())
app.use(express.static(path.join(__dirname, "../client")))
app.use("/admin/api", adminRoutes)

// Routes
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "../client/index.html"))
})

app.get("/admin", (req, res) => {
    const token = req.query.token || req.get("x-admin-token")
    if (token !== config.ADMIN_TOKEN) {
        return res.status(401).send("Unauthorized")
    }
    res.sendFile(path.join(__dirname, "../client/admin.html"))
})

app.get("/health", (req, res) => {
    res.json({
        status: "ok"
    })
})

// Socket.IO: Regular chat namespace
const rooms = new Map() // Map<room, Set<socketId>>
const socketUsers = new Map() // Map<socketId, {nickname, currentRoom}>
const privateChats = new Map() // Map<conversationId, {messages: [], participants: Set}>
const dmUserStates = new Map() // Map<socketId, {inDMWith: null}> to track if user is in DM mode

io.on("connection", (socket) => {
    console.log(`[Server] User connected: ${socket.id}`)

    socket.on("user:join", (data) => {
        const {
            nickname
        } = data
        const room = data.room || "global"

        socketUsers.set(socket.id, {
            nickname,
            currentRoom: room
        })
        dmUserStates.set(socket.id, {
            inDMWith: null
        })

        if (!rooms.has(room)) {
            rooms.set(room, new Set())
        }
        rooms.get(room).add(socket.id)
        socket.join(room)

        const roomUsers = Array.from(rooms.get(room))
            .map((id) => socketUsers.get(id) ? .nickname)
            .filter(Boolean)

        console.log(`[Server] ${nickname} joined room "${room}". Users: ${roomUsers.join(", ")}`)

        io.to(room).emit("presence:update", {
            room,
            onlineCount: rooms.get(room).size,
            users: roomUsers,
        })
    })

    socket.on("chat:message", (data) => {
        const user = socketUsers.get(socket.id)
        if (!user) return

        const {
            text
        } = data
        const room = user.currentRoom || "global"
        const ts = new Date().toISOString()

        stats.recordMessage()

        const message = {
            room,
            nickname: user.nickname,
            text,
            ts,
        }

        logger.appendMessage(message)
        console.log(`[${room}] ${user.nickname}: ${text}`)

        io.to(room).emit("chat:message", message)
    })

    socket.on("dm:send", (data) => {
        const sender = socketUsers.get(socket.id)
        if (!sender) return

        const {
            toUser,
            message
        } = data
        const ts = new Date().toISOString()
        const conversationId = [sender.nickname, toUser].sort().join("__")

        // Find recipient socket ID
        let recipientSocketId = null
        for (const [id, user] of socketUsers.entries()) {
            if (user.nickname === toUser) {
                recipientSocketId = id
                break
            }
        }

        if (!recipientSocketId) {
            socket.emit("dm:error", {
                message: `${toUser} is not online`,
            })
            return
        }

        // Store message in private chat history
        if (!privateChats.has(conversationId)) {
            privateChats.set(conversationId, {
                messages: [],
                participants: new Set([sender.nickname, toUser]),
            })
        }

        const dmMessage = {
            conversationId,
            from: sender.nickname,
            to: toUser,
            message,
            ts,
        }

        privateChats.get(conversationId).messages.push(dmMessage)

        io.to(recipientSocketId).emit("dm:receive", {
            ...dmMessage,
            isOwn: false,
        })

        socket.emit("dm:receive", {
            ...dmMessage,
            isOwn: true,
        })

        stats.recordMessage()
        logger.appendMessage({
            type: "dm",
            from: sender.nickname,
            to: toUser,
            text: message,
            ts,
        })

        console.log(`[DM] ${sender.nickname} -> ${toUser}: ${message} (Private)`)
    })

    socket.on("mode:switchToGroup", (data) => {
        const user = socketUsers.get(socket.id)
        if (!user) return

        dmUserStates.get(socket.id).inDMWith = null
        console.log(`[Server] ${user.nickname} switched to Group Chat mode`)
    })

    socket.on("mode:switchToDM", (data) => {
        const user = socketUsers.get(socket.id)
        if (!user) return

        const {
            toUser
        } = data
        dmUserStates.get(socket.id).inDMWith = toUser
        console.log(`[Server] ${user.nickname} switched to DM mode with ${toUser}`)
    })

    socket.on("room:create", (data) => {
        const {
            room
        } = data
        if (!rooms.has(room)) {
            rooms.set(room, new Set())
            console.log(`[Server] Room created: ${room}`)
        }
    })

    socket.on("room:join", (data) => {
        const user = socketUsers.get(socket.id)
        if (!user) return

        const {
            room
        } = data
        const oldRoom = user.currentRoom || "global"

        dmUserStates.get(socket.id).inDMWith = null

        if (rooms.has(oldRoom)) {
            rooms.get(oldRoom).delete(socket.id)
            const roomUsers = Array.from(rooms.get(oldRoom))
                .map((id) => socketUsers.get(id) ? .nickname)
                .filter(Boolean)

            io.to(oldRoom).emit("presence:update", {
                room: oldRoom,
                onlineCount: rooms.get(oldRoom).size,
                users: roomUsers,
            })
        }

        if (!rooms.has(room)) {
            rooms.set(room, new Set())
        }
        rooms.get(room).add(socket.id)
        socket.leave(oldRoom)
        socket.join(room)

        user.currentRoom = room

        const roomUsers = Array.from(rooms.get(room))
            .map((id) => socketUsers.get(id) ? .nickname)
            .filter(Boolean)

        console.log(`[Server] ${user.nickname} switched to room "${room}"`)

        io.to(room).emit("presence:update", {
            room,
            onlineCount: rooms.get(room).size,
            users: roomUsers,
        })
    })

    socket.on("room:leave", (data) => {
        const user = socketUsers.get(socket.id)
        if (!user) return

        const {
            room
        } = data

        if (rooms.has(room)) {
            rooms.get(room).delete(socket.id)
            const roomUsers = Array.from(rooms.get(room))
                .map((id) => socketUsers.get(id) ? .nickname)
                .filter(Boolean)

            io.to(room).emit("presence:update", {
                room,
                onlineCount: rooms.get(room).size,
                users: roomUsers,
            })
        }
    })

    socket.on("users:list", () => {
        const users = Array.from(socketUsers.values())
            .map((u) => u.nickname)
            .filter((u) => u !== socketUsers.get(socket.id) ? .nickname)
        socket.emit("users:list", users)
    })

    socket.on("disconnect", () => {
        const user = socketUsers.get(socket.id)
        if (user) {
            const room = user.currentRoom || "global"
            if (rooms.has(room)) {
                rooms.get(room).delete(socket.id)
                const roomUsers = Array.from(rooms.get(room))
                    .map((id) => socketUsers.get(id) ? .nickname)
                    .filter(Boolean)

                io.to(room).emit("presence:update", {
                    room,
                    onlineCount: rooms.get(room).size,
                    users: roomUsers,
                })
            }
            console.log(`[Server] ${user.nickname} disconnected`)
        }
        socketUsers.delete(socket.id)
        dmUserStates.delete(socket.id)
    })
})


// Admin Socket.IO namespace
io.of("/admin").on("connection", (socket) => {
    const token = socket.handshake.query.token || socket.handshake.headers["x-admin-token"]

    if (token !== config.ADMIN_TOKEN) {
        console.log("[Admin] Unauthorized connection attempt")
        socket.disconnect()
        return
    }

    console.log("[Admin] Admin connected:", socket.id)

    // Send initial data
    socket.emit("admin:presence", {
        onlineCount: socketUsers.size,
        users: Array.from(socketUsers.values()).map((u) => u.nickname),
    })

    socket.emit("admin:stats", stats.getStats())

    socket.emit("admin:tail", {
        lastN: logger.readLastN(20),
    })

    // Periodic updates
    const interval = setInterval(() => {
        socket.emit("admin:presence", {
            onlineCount: socketUsers.size,
            users: Array.from(socketUsers.values()).map((u) => u.nickname),
        })

        socket.emit("admin:stats", stats.getStats())
    }, 5000)

    socket.on("disconnect", () => {
        clearInterval(interval)
        console.log("[Admin] Admin disconnected:", socket.id)
    })
})

// Start server
server.listen(config.PORT, () => {
    console.log(`\n✨ Realtime Chat Server running on http://localhost:${config.PORT}`)
    console.log(`📊 Admin Dashboard: http://localhost:${config.PORT}/admin?token=${config.ADMIN_TOKEN}\n`)
})

process.on("uncaughtException", (error) => {
    console.error("[Server] Uncaught Exception:", error)
})

process.on("unhandledRejection", (reason, promise) => {
    console.error("[Server] Unhandled Rejection at:", promise, "reason:", reason)
})
