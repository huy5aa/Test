# MODULE SERVER

> 📘 *Sinh viên mô tả phần **server** tại đây. Điền đầy đủ theo framework và bài toán của nhóm.*

---

## 🎯 MỤC TIÊU

Server chịu trách nhiệm:
- Tiếp nhận yêu cầu từ client
- Xử lý dữ liệu/tính toán
- Trả kết quả cho client

---

## ⚙️ CÔNG NGHỆ SỬ DỤNG

| Thành phần | Công nghệ |
|------------|-----------|
| Ngôn ngữ | Node.js (JavaScript runtime) |
| Framework | Express.js – dùng để tạo web server và REST API |
| Thư viện realtime | Socket.IO – hỗ trợ giao tiếp hai chiều giữa client và server |
| Cơ sở dữ liệu / Lưu trữ | File JSON (log tin nhắn, thống kê) |
---

## 🚀 HƯỚNG DẪN CHẠY

### Cài đặt
```bash
npm install socket.io chart.js express
```

### Khởi động server
```bash
cd source/server
npm start
```

Server chạy tại: `http://localhost:8080`

---

## 🔗 API

| Endpoint | Method | Input | Output |
|----------|--------|-------|--------|
| `/health` | GET | — | `{"status":"ok"}` |
| `/logs` | GET | — | `[{"sender":"A","receiver":"B","message":"Hi","timestamp":"2025-11-05T12:00:00Z"}, ...]` |
| `/stats` | GET | — | `{"usersOnline":5,"activeRooms":3,"totalMessages":42}` |
| `/api/message` | POST | `{"sender":"user1","room":"general","message":"Hello"}` | `{"status":"sent","timestamp":"..."}` |
| `/api/direct` | POST | `{"from":"user1","to":"user2","message":"Hi"}` | `{"status":"sent"}` |

> **Lưu ý:** Bổ sung các endpoint của nhóm vào bảng trên.

---

## 📦 CẤU TRÚC
```
server/
├── README.md
├── server.js # điểm khởi chạy chính
├── routes/
│   └── admin.js # API hoặc socket event dành cho dashboard
├── utils/
|   ├── e2e.test.mjs
|   ├── logger.js # Ghi log tin nhắn
|   └── stats.js # Xử lí thống kê cho dashboard
└── logs/
    └── chat_log.json # Lưu lịch sử chat
```

---

## 🧪 TEST
```bash
# Test API bằng curl
curl http://localhost:3000/health
curl http://localhost:3000/logs
curl http://localhost:3000/stats
```

---

## 📝 GHI CHÚ

- Port mặc định: **8080**
- Có thể thay đổi trong file `.env` hoặc config