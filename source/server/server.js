const path = require("path");
const express = require("express");
const http = require("http");
const {
    Server
} = require("socket.io");
const adminRoutes = require("./routes/admin");
const {
    appendMessage
} = require("./utils/logger");
const {
    messagesPerMinute
} = require("./utils/stats");
const {
    PORT,
    HOST
} = require("../common/config");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*"
    }
});

// phục vụ client tĩnh
const clientDir = path.join(__dirname, "..", "client");
app.use(express.static(clientDir));
app.use("/admin/api", adminRoutes);

// dữ liệu runtime
const onlineUsers = new Map(); // socketId -> nickname
const messages = []; // { user, text, timestamp }

// namespace cho admin (tách kênh)
const ioAdmin = io.of("/admin");

// socket cho client
io.on("connection", (socket) => {
    console.log("client connected:", socket.id);

    socket.on("join", (nickname) => {
        onlineUsers.set(socket.id, String(nickname || "guest"));
        io.emit("onlineUsers", Array.from(onlineUsers.values()));
    });

    socket.on("chatMessage", (payload) => {
        const user = onlineUsers.get(socket.id) || "guest";
        const msg = {
            user,
            text: String(payload ?.text || ""),
            timestamp: new Date().toISOString()
        };
        messages.push(msg);
        appendMessage(msg);
        io.emit("message", msg);
    });

    socket.on("disconnect", () => {
        onlineUsers.delete(socket.id);
        io.emit("onlineUsers", Array.from(onlineUsers.values()));
        console.log("client disconnected:", socket.id);
    });
});

// admin dashboard realtime
ioAdmin.on("connection", (socket) => {
    console.log("admin connected:", socket.id);
    // gửi dữ liệu ban đầu
    socket.emit("snapshot", {
        online: Array.from(onlineUsers.values()),
        totalMessages: messages.length,
        mpm: messagesPerMinute(messages, 12)
    });

    // cập nhật định kỳ 2 giây/lần
    const timer = setInterval(() => {
        socket.emit("stats", {
            online: Array.from(onlineUsers.values()),
            totalMessages: messages.length,
            mpm: messagesPerMinute(messages, 12)
        });
    }, 2000);

    socket.on("disconnect", () => {
        clearInterval(timer);
        console.log("admin disconnected:", socket.id);
    });
});

// route tiện lợi
app.get("/", (_, res) => res.sendFile(path.join(clientDir, "index.html")));
app.get("/admin", (_, res) => res.sendFile(path.join(clientDir, "admin.html")));

server.listen(PORT, HOST, () => {
    console.log(`Server running at http://${HOST}:${PORT}`);
});