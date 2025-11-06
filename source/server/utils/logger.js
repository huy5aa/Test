// Logger utility for persisting chat messages
const fs = require("fs")
const path = require("path")
const config = require("../../common/config")

class Logger {
  constructor() {
    this.logFile = config.LOG_FILE
    this.logDir = config.LOG_DIR
    this.ensureLogFile()
  }

  ensureLogFile() {
    try {
      if (!fs.existsSync(this.logDir)) {
        fs.mkdirSync(this.logDir, { recursive: true })
      }
      if (!fs.existsSync(this.logFile)) {
        fs.writeFileSync(this.logFile, JSON.stringify([], null, 2))
      }
    } catch (error) {
      console.error("[Logger] Error creating log file:", error.message)
    }
  }

  appendMessage(message) {
    try {
      const logs = this.readLogs()
      logs.push({
        ts: new Date().toISOString(),
        ...message,
      })
      fs.writeFileSync(this.logFile, JSON.stringify(logs, null, 2))
    } catch (error) {
      console.error("[Logger] Error appending message:", error.message)
    }
  }

  readLogs() {
    try {
      if (!fs.existsSync(this.logFile)) {
        return []
      }
      const data = fs.readFileSync(this.logFile, "utf8")
      return JSON.parse(data)
    } catch (error) {
      console.error("[Logger] Error reading logs:", error.message)
      return []
    }
  }

  readLastN(n = 20) {
    try {
      const logs = this.readLogs()
      return logs.slice(Math.max(0, logs.length - n))
    } catch (error) {
      console.error("[Logger] Error reading last N logs:", error.message)
      return []
    }
  }

  readLastNByRoom(room, n = 20) {
    try {
      const logs = this.readLogs()
      return logs.filter((log) => log.room === room || !log.room).slice(Math.max(0, logs.length - n))
    } catch (error) {
      console.error("[Logger] Error reading room logs:", error.message)
      return []
    }
  }
}

module.exports = new Logger()
