// Admin dashboard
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
  
      this.socket = window.io("/admin", {
        query: { token },
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5,
      })
  
      this.socket.on("connect", () => {
        console.log("[Admin] Connected to admin namespace")
        this.socket.emit("admin:request-presence")
        this.socket.emit("admin:request-stats")
        this.socket.emit("admin:request-logs")
      })
  
      this.socket.on("admin:presence", (data) => {
        console.log("[Admin] Presence update:", data)
        this.updatePresence(data)
      })
  
      this.socket.on("admin:stats", (data) => {
        console.log("[Admin] Stats update:", data)
        this.updateStats(data)
      })
  
      this.socket.on("admin:logs", (data) => {
        console.log("[Admin] Logs update:", data)
        this.displayLogs(data.logs)
      })
  
      this.socket.on("connect_error", (error) => {
        console.error("[Admin] Connection error:", error)
      })
  
      this.socket.on("disconnect", () => {
        console.log("[Admin] Disconnected")
      })
    }
  
    setupChart() {
      const ctx = document.getElementById("chart")
      if (!ctx) {
        console.error("[Admin] Chart canvas not found")
        return
      }
  
      this.chart = new window.Chart(ctx.getContext("2d"), {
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
      const totalEl = document.getElementById("stat-total")
      const rateEl = document.getElementById("stat-rate")
  
      if (totalEl) totalEl.textContent = stats.totalMessages || 0
      if (rateEl) rateEl.textContent = stats.ratePerMin || 0
  
      const now = new Date().toLocaleTimeString()
      this.messageRates.push({ time: now, rate: stats.ratePerMin || 0 })
      if (this.messageRates.length > 20) {
        this.messageRates.shift()
      }
  
      if (this.chart) {
        this.chart.data.labels = this.messageRates.map((m) => m.time)
        this.chart.data.datasets[0].data = this.messageRates.map((m) => m.rate)
        this.chart.update()
      }
    }
  
    updatePresence(data) {
      const onlineEl = document.getElementById("stat-online")
      if (onlineEl) onlineEl.textContent = data.onlineCount || 0
  
      const usersList = document.getElementById("admin-users-list")
      if (!usersList) return
  
      usersList.innerHTML = ""
      if (data.users && Array.isArray(data.users)) {
        data.users.forEach((user) => {
          const li = document.createElement("li")
          li.className = "user-item"
          li.innerHTML = `<span class="user-badge">👤</span> ${user}`
          usersList.appendChild(li)
        })
      }
    }
  
    displayLogs(logs) {
      const container = document.getElementById("logs-container")
      if (!container) return
  
      container.innerHTML = ""
  
      if (!logs || !Array.isArray(logs)) {
        container.innerHTML = "<p>No messages yet</p>"
        return
      }
  
      logs.forEach((log) => {
        const entry = document.createElement("div")
        entry.className = "log-entry"
  
        if (log.type === "dm") {
          entry.innerHTML = `
            <strong class="log-sender">[DM] ${log.from} → ${log.to}:</strong>
            <span class="log-text">${log.text}</span>
            <div class="log-timestamp">${new Date(log.ts).toLocaleTimeString()}</div>
          `
        } else {
          const room = log.room ? `[${log.room}]` : "[global]"
          entry.innerHTML = `
            <strong class="log-sender">${room} ${log.nickname}:</strong>
            <span class="log-text">${log.text}</span>
            <div class="log-timestamp">${new Date(log.ts).toLocaleTimeString()}</div>
          `
        }
  
        container.appendChild(entry)
      })
    }
  
    setupLogoutButton() {
      const logoutBtn = document.getElementById("logout-btn")
      if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
          window.location.href = "/"
        })
      }
    }
  }
  
  window.addEventListener("DOMContentLoaded", () => {
    new AdminDashboard()
  })
  