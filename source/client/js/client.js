const socket = io(); // default namespace
const user = prompt("Enter your nickname:") || `guest_${Math.floor(Math.random()*1000)}`;
document.getElementById("userLabel").textContent = user;

socket.emit("join", user);

const $messages = document.getElementById("messages");
const $onlineList = document.getElementById("onlineList");
const $onlineCount = document.getElementById("onlineCount");
const $onlineCountTop = document.getElementById("onlineCountTop");
const $input = document.getElementById("msgInput");
const $btn = document.getElementById("sendBtn");

function renderMessage({
    user,
    text,
    timestamp
}) {
    const bubble = document.createElement("div");
    bubble.className = `bubble ${user === window.user ? "me" : ""}`;
    bubble.innerHTML = `<div class="author">${user}</div>
                      <div class="text">${text}</div>
                      <div class="time">${new Date(timestamp).toLocaleTimeString()}</div>`;
    $messages.appendChild(bubble);
    $messages.scrollTop = $messages.scrollHeight;
}
window.user = user;

$btn.onclick = () => {
    const text = $input.value.trim();
    if (!text) return;
    socket.emit("chatMessage", {
        text
    });
    $input.value = "";
};

$input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") $btn.click();
});

socket.on("message", renderMessage);

socket.on("onlineUsers", (list) => {
    $onlineList.innerHTML = "";
    list.forEach(u => {
        const li = document.createElement("li");
        li.textContent = u;
        $onlineList.appendChild(li);
    });
    $onlineCount.textContent = String(list.length);
    $onlineCountTop.textContent = String(list.length);
});