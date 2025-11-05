// Configuration for the chat application
module.exports = {
    PORT: process.env.PORT || 3000,
    ADMIN_TOKEN: process.env.ADMIN_TOKEN || "admin123",
    ENCRYPTION_ENABLED: process.env.ENCRYPTION_ENABLED === "true",
    ENCRYPTION_KEY: process.env.ENCRYPTION_KEY || "default-secret-key-32-chars-min!!",
    LOG_DIR: "./source/server/logs",
    LOG_FILE: "./source/server/logs/chat_log.json",
}