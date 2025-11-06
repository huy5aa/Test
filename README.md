# BÀI TẬP LỚN: LẬP TRÌNH MẠNG  

## [Realtime Web Chat System with Admin Dashboard (Chat over WebSocket)]

> 📘 *Mẫu README này là khung hướng dẫn. Sinh viên chỉ cần điền thông tin của nhóm và nội dung dự án theo từng mục.*

---

## 🧑‍💻 THÔNG TIN NHÓM

| STT | Họ và Tên | MSSV | Email | Đóng góp |
|-----|-----------|------|-------|----------|
| 1 | Nguyễn Văn Hải | B22DCCN270 | thantrym@gmail.com | Server logic + Room/DM handler|
| 2 | Bùi Vũ Huy | B22DCAT140 | huybv271@gmail.com |Client UI + DM UI + Socket client|
| 3 | Vũ Đức Kiên | B22DCDT158 | vuduckien26082k4@gmail.com |Logging + Stats + Admin|

**Tên nhóm:** Nhóm 03 – Lập trình mạng  
**Chủ đề đã đăng ký:** Realtime Web Chat System with Admin Dashboard (Chat over WebSocket)

---

## 🧠 MÔ TẢ HỆ THỐNG

> Xây dựng hệ thống chat realtime hoạt động qua WebSocket, cho phép nhiều người dùng trò chuyện trực tiếp thông qua server trung tâm.
Ứng dụng bao gồm giao diện chat người dùng và bảng quản trị (admin dashboard) hiển thị thông tin realtime về người dùng đang online, log tin nhắn và thống kê hoạt động.
Các chức năng chính:
    Người dùng đăng nhập bằng nickname, tham gia phòng chat chung.
    Gửi và nhận tin nhắn realtime qua kết nối WebSocket.
    Hệ thống quản lý danh sách người dùng đang online.
    Dashboard admin hiển thị:
    Danh sách user đang kết nối.
    Lịch sử tin nhắn (chat log).
    Biểu đồ thống kê lưu lượng tin nhắn theo thời gian.
    (Tuỳ chọn nâng cao) Mã hóa nội dung tin nhắn bằng AES trước khi truyền.


**Cấu trúc logic tổng quát:**
```
Client (trình duyệt)
        ⇅   WebSocket
Server (Express + Socket.IO)
        ⇅
Dashboard / Log Storage (JSON file hoặc database)
```

**Sơ đồ hệ thống:**

![System Diagram](./statics/diagram.png)

---

## ⚙️ CÔNG NGHỆ SỬ DỤNG

> Liệt kê công nghệ, framework, thư viện chính mà nhóm sử dụng.

| Thành phần | Công nghệ | Ghi chú |
|------------|-----------|---------|
| Server | Node.js 20 + Express.js + Socket.IO | Xử lý WebSocket, broadcast tin nhắn, quản lý người dùng |
| Client (Chat UI) | HTML5 + CSS3 + JavaScript + Socket.IO Client | Giao diện web chat realtime |
| Admin Dashboard | HTML + JS + Chart.js | Hiển thị log, người online, biểu đồ thống kê |
| Lưu trữ log | JSON file (chat_log.json) hoặc MongoDB | Ghi lại tin nhắn và sự kiện hệ thống |
| Bảo mật (tùy chọn) | AES / JWT | Mã hóa nội dung tin nhắn hoặc xác thực admin |

---

## 🚀 HƯỚNG DẪN CHẠY DỰ ÁN

### 1. Clone repository
```bash
git clone <repository-url>
cd assignment-network-project
```

### 2. Chạy server
```bash
cd source/server
npm init -y
npm install express socket.io chart.js
node server.js
```

### 3. Chạy client
```bash
cd source/client
# Không cần khởi động riêng client vì Express server đã tự phục vụ giao diện web
```

### 4. Kiểm thử nhanh
Chat realtime
        Gửi tin nhắn từ một tab → tin sẽ xuất hiện ngay lập tức ở các tab khác.
        Danh sách người online cập nhật realtime khi có người vào/thoát.
Dashboard admin
        Mở http://localhost:3000/admin để xem:
        Tổng số tin nhắn gửi đi.
        Số người đang online.
        Biểu đồ thống kê tin nhắn theo thời gian (Chart.js cập nhật realtime).
Log lưu trữ
        Mở file source/server/logs/chat_log.json


---

## 🔗 GIAO TIẾP (GIAO THỨC SỬ DỤNG)

| Endpoint | Protocol | Method | Input | Output |
|----------|----------|--------|-------|--------|
| / | HTTP/1.1 | GET |  | Giao diện web chat (index.html) |
| /admin | HTTP/1.1 | POST | — | Giao diện dashboard (admin.html) |
| /admin/api/logs | HTTP/1.1 | POST | — | JSON danh sách log tin nhắn |
| /health | HTTP/1.1 | POST | — | {"status": "ok"} |

---

## 📊 KẾT QUẢ THỰC NGHIỆM

> Đưa ảnh chụp kết quả hoặc mô tả log chạy thử.

![Demo Result](./statics/result.png)

---

## 🧩 CẤU TRÚC DỰ ÁN
```
assignment-network-project/
├── README.md
├── INSTRUCTION.md
├── statics/
│   ├── diagram.png
│   └── dataset_sample.csv
└── source/
    ├── .gitignore
    ├── client/
    │   ├── README.md
    │   ├── index.html # Trang chat chính
    |   ├── admin.html # Trang dashboard admin
    |   ├── js/
    |   |   └── client.js # Kết nối socket từ client chat
    |   |   └── admin.js # Nhận dữ liệu realtime cho dashboard
    |   └── css/
    |       └── style.css # Giao diện đơn giản
    ├── server/
    │   ├── README.md
    │   ├── server.js # điểm khởi chạy chính
    │   ├── routes/
    │   │    └── admin.js # API hoặc socket event dành cho dashboard
    │   ├── utils/
    |   |   ├── e2e.test.mjs
    |   |   ├── logger.js # Ghi log tin nhắn
    |   |   └── stats.js # Xử lí thống kê cho dashboard
    |   └── logs/
    |       └── chat_log.json # Lưu lịch sử chat
    └── common/
        ├── config.js # PORT, SERVER_URL
        └── encryption.js # Hàm mã hóa AES
```

---

## 🧩 HƯỚNG PHÁT TRIỂN THÊM

> Nêu ý tưởng mở rộng hoặc cải tiến hệ thống.

- [ ] Cải thiện giao diện người dùng
- [ ] Thêm tính năng xác thực và phân quyền
- [ ] Tối ưu hóa hiệu suất
- [ ] Triển khai trên cloud

---

## 📝 GHI CHÚ

- Repo tuân thủ đúng cấu trúc đã hướng dẫn trong `INSTRUCTION.md`.
- Đảm bảo test kỹ trước khi submit.

---

## 📚 TÀI LIỆU THAM KHẢO

> (Nếu có) Liệt kê các tài liệu, API docs, hoặc nguồn tham khảo đã sử dụng.
