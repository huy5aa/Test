const adminSocket = io("/admin");

const $kpiOnline = document.getElementById("kpiOnline");
const $kpiTotal = document.getElementById("kpiTotal");
const $onlineList = document.getElementById("adminOnlineList");

let chart;

function ensureChart(ctx, labels, data) {
    if (chart) {
        chart.data.labels = labels;
        chart.data.datasets[0].data = data;
        chart.update();
        return chart;
    }
    chart = new Chart(ctx, {
        type: "line",
        data: {
            labels,
            datasets: [{
                label: "Msg/min",
                data,
                borderWidth: 2,
                tension: 0.2
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

function renderSnapshot(payload) {
    const {
        online,
        totalMessages,
        mpm
    } = payload;
    $kpiOnline.textContent = online.length;
    $kpiTotal.textContent = totalMessages;
    $onlineList.innerHTML = "";
    online.forEach(u => {
        const li = document.createElement("li");
        li.textContent = u;
        $onlineList.appendChild(li);
    });
    const labels = mpm.map(x => new Date(x.ts).toLocaleTimeString());
    const values = mpm.map(x => x.count);
    ensureChart(document.getElementById("mpmChart").getContext("2d"), labels, values);
}

adminSocket.on("snapshot", renderSnapshot);
adminSocket.on("stats", renderSnapshot);