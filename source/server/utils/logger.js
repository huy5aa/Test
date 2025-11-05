const fs = require("fs");
const path = require("path");
const LOG_PATH = path.join(__dirname, "..", "logs", "chat_log.json");

// đảm bảo file tồn tại
if (!fs.existsSync(LOG_PATH)) fs.writeFileSync(LOG_PATH, "[]", "utf8");

function appendMessage(messageObj) {
    try {
        const data = JSON.parse(fs.readFileSync(LOG_PATH, "utf8"));
        data.push(messageObj);
        fs.writeFileSync(LOG_PATH, JSON.stringify(data, null, 2), "utf8");
    } catch (e) {
        console.error("Logger write error:", e.message);
    }
}

module.exports = {
    appendMessage,
    LOG_PATH
};