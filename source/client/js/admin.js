import { Chart } from "@/components/ui/chart"
// Admin dashboard
const io = require("socket.io-client") // Declare the io variable

class AdminDashboard {
  constructor() {
    this.chart = null
    this.messageRates = []
    this.connectSocket()
    this.setupChart()
    this.setupLogoutButton()
  }

  connectSocket() {
    const urlParams = new URLSearchParams(window.location.search)
    const token = urlParams.get("token")

    this.socket = io("/admin", {
      query: { token },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    })

    this.socket.on("connect", () => {
      console.log("[Admin] Connected")
    })

    this.socket.on("admin:presence", (data) => {
      this.updatePresence(data)
    })

    this.socket.on("admin:stats", (data) => {
      this.updateStats(data)
    })

    this.socket.on("admin:tail", (data) => {
      this.displayLogs(data.lastN)
    })

    this.socket.on("connect_error", (error) => {
      console.error("[Admin] Connection error:", error)
    })

    this.socket.on("disconnect", () => {
      console.log("[Admin] Disconnected")
    })
  }

  setupChart() {
    const ctx = document.getElementById("chart").getContext("2d")
    this.chart = new Chart(ctx, {
      type: "line",
      data: {
        labels: [],
        datasets: [
          {
            label: "Messages/Min",
            data: [],
            borderColor: "#667eea",
            backgroundColor: "rgba(102, 126, 234, 0.1)",
            tension: 0.4,
            fill: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: {
            display: true,
          },
        },
        scales: {
          y: {
            beginAtZero: true,
          },
        },
      },
    })
  }

  updateStats(stats) {
    document.getElementById("stat-total").textContent = stats.totalMessages
    document.getElementById("stat-rate").textContent = stats.ratePerMin

    // Update chart
    const now = new Date().toLocaleTimeString()
    this.messageRates.push({ time: now, rate: stats.ratePerMin })
    if (this.messageRates.length > 20) {
      this.messageRates.shift()
    }

    this.chart.data.labels = this.messageRates.map((m) => m.time)
    this.chart.data.datasets[0].data = this.messageRates.map((m) => m.rate)
    this.chart.update()
  }

  updatePresence(data) {
    document.getElementById("stat-online").textContent = data.onlineCount

    const usersList = document.getElementById("admin-users-list")
    usersList.innerHTML = ""
    data.users.forEach((user) => {
      const li = document.createElement("li")
      li.className = "user-item"
      li.textContent = user
      usersList.appendChild(li)
    })
  }

  displayLogs(logs) {
    const container = document.getElementById("logs-container")
    container.innerHTML = ""

    logs.forEach((log) => {
      const entry = document.createElement("div")
      entry.className = "log-entry"

      if (log.type === "dm") {
        entry.innerHTML = `<strong>[DM] ${log.from} → ${log.to}:</strong> ${log.text}<div class="log-timestamp">${new Date(log.ts).toLocaleTimeString()}</div>`
      } else {
        const room = log.room ? `[${log.room}]` : "[global]"
        entry.innerHTML = `<strong>${room} ${log.nickname}:</strong> ${log.text}<div class="log-timestamp">${new Date(log.ts).toLocaleTimeString()}</div>`
      }

      container.appendChild(entry)
    })
  }

  setupLogoutButton() {
    document.getElementById("logout-btn").addEventListener("click", () => {
      window.location.href = "/"
    })
  }
}

window.addEventListener("DOMContentLoaded", () => {
  new AdminDashboard()
})
