class ChatClient {
    constructor() {
      this.socket = null
      this.nickname = null
      this.currentRoom = "global"
      this.isConnected = false
      this.rooms = new Set(["global"])
      this.conversations = new Map()
      this.activeConversation = null
      this.currentMode = "group" // "group" or "dm"
  
      this.setupEventListeners()
      this.setupModal()
    }
  
    setupEventListeners() {
      document.getElementById("join-btn").addEventListener("click", () => this.joinChat())
      document.getElementById("nickname-input").addEventListener("keypress", (e) => {
        if (e.key === "Enter") this.joinChat()
      })
  
      document.getElementById("send-btn").addEventListener("click", () => this.sendMessage())
      document.getElementById("message-input").addEventListener("keypress", (e) => {
        if (e.key === "Enter") this.sendMessage()
      })
  
      document.getElementById("create-room-btn").addEventListener("click", () => this.promptCreateRoom())
      document.getElementById("mode-group-btn")?.addEventListener("click", () => this.switchToGroupChat())
      document.getElementById("mode-dm-btn")?.addEventListener("click", () => this.switchToDMPanel())
    }
  
    setupModal() {
      const modal = document.getElementById("join-modal")
      const nicknameInput = document.getElementById("nickname-input")
      modal.classList.remove("hidden")
      nicknameInput.focus()
    }
  
    joinChat() {
      const nicknameInput = document.getElementById("nickname-input")
      const nickname = nicknameInput.value.trim()
  
      if (!nickname) {
        alert("Please enter a nickname")
        return
      }
  
      this.nickname = nickname
      this.connectSocket()
      document.getElementById("join-modal").classList.add("hidden")
    }
  
    connectSocket() {
      const io = window.io
      this.socket = io("/", {
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5,
      })
  
      this.socket.on("connect", () => {
        console.log("[Client] Connected to server")
        this.isConnected = true
        this.updateStatus(true)
        this.socket.emit("user:join", {
          nickname: this.nickname,
          room: this.currentRoom,
        })
        this.socket.emit("users:list")
      })
  
      this.socket.on("chat:message", (message) => {
        if (this.currentMode === "group" && message.room === this.currentRoom) {
          this.displayMessage(message)
        }
      })
  
      this.socket.on("presence:update", (data) => {
        if (this.currentMode === "group" && data.room === this.currentRoom) {
          this.updatePresence(data)
        }
        this.updateOnlineUsersForDM(data.users)
      })
  
      this.socket.on("dm:receive", (data) => {
        if (this.currentMode === "dm" && this.activeConversation?.toUser === data.from) {
          this.displayDM(data)
        } else {
          this.displayDM(data) // Store in background
        }
      })
  
      this.socket.on("dm:error", (data) => {
        if (this.currentMode === "dm") {
          this.addMessage(`Error: ${data.message}`, "system")
        }
      })
  
      this.socket.on("users:list", (users) => {
        this.updateOnlineUsersForDM(users)
      })
  
      this.socket.on("disconnect", () => {
        console.log("[Client] Disconnected from server")
        this.isConnected = false
        this.updateStatus(false)
      })
  
      this.socket.on("connect_error", (error) => {
        console.error("[Client] Connection error:", error)
      })
    }
  
    sendMessage() {
      const input = document.getElementById("message-input")
      const text = input.value.trim()
  
      if (!text) return
  
      if (text.startsWith("/")) {
        this.handleCommand(text)
        input.value = ""
        return
      }
  
      if (this.currentMode === "dm") {
        if (this.activeConversation) {
          this.sendDM(this.activeConversation.toUser, text)
        } else {
          this.addMessage("Select a user to chat with", "system")
          return
        }
      } else {
        // Group chat mode
        this.socket.emit("chat:message", {
          text,
          room: this.currentRoom,
        })
      }
  
      input.value = ""
      input.focus()
    }
  
    switchToGroupChat() {
      this.currentMode = "group"
      this.activeConversation = null
      this.socket.emit("mode:switchToGroup")
      document.getElementById("messages-container").innerHTML = ""
      document.getElementById("chat-header-title").textContent = `Room: ${this.currentRoom}`
      document.getElementById("current-mode").textContent = "Group Chat"
      document.getElementById("sidebar-main").style.display = "block"
      document.getElementById("dm-panel-container").style.display = "none"
      document.getElementById("message-input").placeholder = "Type a message in the group chat..."
      this.addMessage(`Switched to Group Chat - Room: ${this.currentRoom}`, "system")
    }
  
    switchToDMPanel() {
      this.currentMode = "dm"
      this.socket.emit("mode:switchToDM", { toUser: null })
      document.getElementById("messages-container").innerHTML = ""
      document.getElementById("chat-header-title").textContent = "Direct Messages"
      document.getElementById("current-mode").textContent = "Private Chat"
      document.getElementById("sidebar-main").style.display = "none"
      document.getElementById("dm-panel-container").style.display = "block"
      document.getElementById("message-input").placeholder = "Select a user to start chatting..."
      this.addMessage("Select a user from the list to start a private conversation", "system")
    }
  
    handleCommand(command) {
      const parts = command.split(" ")
      const cmd = parts[0].toLowerCase()
  
      switch (cmd) {
        case "/help":
          this.toggleCommandsHelp()
          break
        case "/rooms":
          this.listRooms()
          break
        case "/create":
          if (parts[1]) {
            this.createRoom(parts[1])
          } else {
            this.addMessage("Usage: /create <room>", "system")
          }
          break
        case "/join":
          if (parts[1]) {
            this.joinRoom(parts[1])
          } else {
            this.addMessage("Usage: /join <room>", "system")
          }
          break
        case "/leave":
          this.leaveRoom()
          break
        case "/users":
          this.switchToDMPanel()
          break
        default:
          this.addMessage("Unknown command. Type /help for available commands.", "system")
      }
    }
  
    // ... existing helper methods ...
  
    toggleCommandsHelp() {
      const help = document.getElementById("commands-help")
      help.style.display = help.style.display === "none" ? "block" : "none"
    }
  
    listRooms() {
      const roomsList = Array.from(this.rooms).join(", ")
      this.addMessage(`Available rooms: ${roomsList}`, "system")
    }
  
    promptCreateRoom() {
      const room = prompt("Enter room name:")
      if (room) {
        this.createRoom(room.trim())
      }
    }
  
    createRoom(room) {
      if (this.rooms.has(room)) {
        this.addMessage(`Room "${room}" already exists.`, "system")
        return
      }
      this.rooms.add(room)
      this.socket.emit("room:create", { room })
      this.updateRoomsList()
      this.addMessage(`Room "${room}" created.`, "system")
    }
  
    joinRoom(room) {
      if (!this.rooms.has(room)) {
        this.addMessage(`Room "${room}" does not exist.`, "system")
        return
      }
      this.currentRoom = room
      this.socket.emit("room:join", { room })
      this.updateRoomsList()
      document.getElementById("messages-container").innerHTML = ""
      document.getElementById("chat-header-title").textContent = `Room: ${room}`
      this.addMessage(`Switched to room: ${room}`, "system")
    }
  
    leaveRoom() {
      if (this.currentRoom === "global") {
        this.addMessage("Cannot leave the global room.", "system")
        return
      }
      this.socket.emit("room:leave", { room: this.currentRoom })
      this.currentRoom = "global"
      this.updateRoomsList()
      document.getElementById("messages-container").innerHTML = ""
      this.addMessage("Switched to room: global", "system")
    }
  
    sendDM(toUser, message) {
      if (toUser === this.nickname) {
        this.addMessage("Cannot send DM to yourself.", "system")
        return
      }
      this.socket.emit("dm:send", { toUser, message })
    }
  
    openDMConversation(toUser) {
      if (toUser === this.nickname) {
        this.addMessage("Cannot send DM to yourself.", "system")
        return
      }
  
      if (this.currentMode !== "dm") {
        this.switchToDMPanel()
      }
  
      const conversationId = [this.nickname, toUser].sort().join("__")
      this.activeConversation = { toUser, conversationId }
  
      const messagesContainer = document.getElementById("messages-container")
      messagesContainer.innerHTML = ""
  
      if (this.conversations.has(conversationId)) {
        const msgs = this.conversations.get(conversationId)
        msgs.forEach((msg) => {
          this.addMessageToDM(msg)
        })
      }
  
      this.addMessage(`--- Private chat with ${toUser} ---`, "system")
      document.getElementById("chat-header-title").textContent = `Chat with ${toUser}`
      this.socket.emit("mode:switchToDM", { toUser })
  
      document.querySelectorAll(".dm-user-item").forEach((el) => {
        el.classList.remove("active-dm")
        if (el.textContent === toUser) {
          el.classList.add("active-dm")
        }
      })
    }
  
    displayDM(data) {
      const conversationId = data.conversationId
      if (!this.conversations.has(conversationId)) {
        this.conversations.set(conversationId, [])
      }
      this.conversations.get(conversationId).push(data)
  
      if (this.currentMode === "dm" && this.activeConversation?.conversationId === conversationId) {
        this.addMessageToDM(data)
      }
    }
  
    addMessageToDM(message) {
      const container = document.getElementById("messages-container")
      const messageEl = document.createElement("div")
      const isOwn = message.isOwn || message.from === this.nickname
  
      messageEl.className = `message ${isOwn ? "own" : "other"}`
  
      const time = new Date(message.ts).toLocaleTimeString()
      messageEl.innerHTML = `
        <div><strong>${message.from}:</strong> ${message.message}</div>
        <div class="message-meta">${time}</div>
      `
  
      container.appendChild(messageEl)
      container.scrollTop = container.scrollHeight
    }
  
    updateOnlineUsersForDM(users) {
      const dmUsersList = document.getElementById("dm-users-list")
      if (!dmUsersList) return
  
      dmUsersList.innerHTML = ""
      users.forEach((user) => {
        if (user !== this.nickname) {
          const li = document.createElement("li")
          li.className = "dm-user-item"
          li.textContent = user
          li.addEventListener("click", () => this.openDMConversation(user))
          dmUsersList.appendChild(li)
        }
      })
    }
  
    displayMessage(message) {
      this.addMessage(
        `${message.nickname}: ${message.text}`,
        message.nickname === this.nickname ? "own" : "other",
        message.ts,
      )
    }
  
    addMessage(text, type = "other", ts = null) {
      const container = document.getElementById("messages-container")
      const messageEl = document.createElement("div")
      messageEl.className = `message ${type}`
  
      const time = ts ? new Date(ts).toLocaleTimeString() : new Date().toLocaleTimeString()
      messageEl.innerHTML = `
        <div>${text}</div>
        <div class="message-meta">${time}</div>
      `
  
      container.appendChild(messageEl)
      container.scrollTop = container.scrollHeight
    }
  
    updatePresence(data) {
      document.getElementById("user-count").textContent = data.onlineCount
      const usersList = document.getElementById("users-list")
      usersList.innerHTML = ""
      data.users.forEach((user) => {
        const li = document.createElement("li")
        li.className = "user-item"
        li.textContent = user
        usersList.appendChild(li)
      })
    }
  
    updateStatus(connected) {
      const indicator = document.getElementById("status-indicator")
      const userNameEl = document.getElementById("user-name")
      if (connected) {
        indicator.style.background = "#10b981"
        userNameEl.textContent = this.nickname
      } else {
        indicator.style.background = "#ef4444"
        userNameEl.textContent = "Disconnected"
      }
    }
  
    updateRoomsList() {
      const roomsList = document.getElementById("rooms-list")
      roomsList.innerHTML = ""
      this.rooms.forEach((room) => {
        const li = document.createElement("li")
        li.className = `room-item ${room === this.currentRoom ? "active" : ""}`
        li.textContent = room
        li.dataset.room = room
        li.addEventListener("click", () => this.joinRoom(room))
        roomsList.appendChild(li)
      })
    }
  }
  
  window.addEventListener("DOMContentLoaded", () => {
    new ChatClient()
  })
  