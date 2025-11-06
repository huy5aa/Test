// Statistics utility for tracking message rates
class Stats {
  constructor() {
    this.totalMessages = 0
    this.messageWindow = [] // {ts, count}
  }

  recordMessage() {
    this.totalMessages++
    const now = Date.now()
    this.messageWindow.push(now)

    // Keep only last 60 seconds
    this.messageWindow = this.messageWindow.filter((ts) => now - ts < 60000)
  }

  getTotalMessages() {
    return this.totalMessages
  }

  getMessagesPerMinute() {
    const now = Date.now()
    this.messageWindow = this.messageWindow.filter((ts) => now - ts < 60000)
    return this.messageWindow.length
  }

  getStats() {
    return {
      totalMessages: this.totalMessages,
      ratePerMin: this.getMessagesPerMinute(),
    }
  }
}

module.exports = new Stats()
