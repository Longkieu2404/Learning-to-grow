# Bé Học Vui — phần mềm học cho trẻ 5-6 tuổi (Toán, Tiếng Việt, Tiếng Anh)

## Cấu trúc
```
public/            Frontend (HTML/CSS/JS) - chạy trên máy tính & điện thoại
  index.html       4 màn hình: đăng nhập, trang chủ, bài tập, kết quả
  css/style.css    Giao diện (nút lớn, màu tươi, hiệu ứng)
  js/config.js     Cấu hình Firebase + địa chỉ backend  <-- cần điền
  js/firebase.js   Đăng nhập/đăng ký, lưu sao & tiến độ (Firestore)
  js/exercises.js  Tạo bài tập (có sẵn + gọi AI)
  js/app.js        Điều khiển chính, giọng đọc, confetti
backend/           Python (Flask) gọi AI tạo bài tập, xác thực token Firebase
firebase.json, firestore.rules
```

## Chạy thử
1. Tạo project Firebase → bật **Authentication (Email/Password)** và **Firestore**.
2. Dán cấu hình web app vào `public/js/config.js`.
3. Chạy frontend: `cd public && python -m http.server 8000` → mở http://localhost:8000
   (chưa cần backend: bài tập sẽ tạo sẵn trong trình duyệt).
4. Bật AI: `cd backend && pip install -r requirements.txt`, đặt `ANTHROPIC_API_KEY` và
   `GOOGLE_APPLICATION_CREDENTIALS`, chạy `python main.py`, rồi đặt `API_BASE="http://localhost:8080"`.

## Âm thanh bảng chữ cái (giống nhau trên mọi thiết bị)
Web phát file mp3 trong `public/audio/letters/` (tên chữ) và `public/audio/words/` (từ minh họa);
thiếu file nào thì tự dùng giọng của trình duyệt. Tạo file một lần bằng một trong hai script (cách đọc lấy từ `n`, `w` trong `public/js/alphabet.js`):
- Google Cloud TTS (dùng API key): đặt biến môi trường `GOOGLE_API_KEY` rồi `python tools/generate_audio_google.py`
- Miễn phí, không cần khóa: `pip install edge-tts` rồi `python tools/generate_audio.py`
Mặc định script tạo cả bảng chữ cái lẫn phần Thế giới âm (`public/audio/sounds/`) và bỏ qua file đã có; chỉ tạo một nhóm: thêm `--set alphabet`, `--set sounds` (Khám phá chữ và âm) `--set van` (Bé khám phá vần) `--set spell` (Đánh vần) hoặc `--set math` (Toán – đếm số lượng, so sánh và phép cộng, 61 file).
Tạo lại vài file: thêm `--only x aw s-b w-ch1 p-readAs --force` (tên file không có `.mp3`). Xem thêm hướng dẫn ở đầu mỗi script. Không đưa API key lên GitHub.

## Triển khai
- Frontend: `firebase deploy --only hosting,firestore` (hoặc GitHub Pages).
- Backend: Cloud Run / Render dùng `backend/Dockerfile`. **Không** để API key trong code frontend.

## Việc nên làm tiếp
Thêm âm thanh/ảnh minh họa riêng, nhiều dạng bài (nối, kéo thả, tập tô chữ), báo cáo cho phụ huynh, nhiều hồ sơ bé trong 1 tài khoản, GitHub Actions tự deploy.

## Xem video (YouTube)
Danh sách bài học video nằm trong `public/js/videos-data.js` (mã video YouTube nhúng bằng khung phát chính thức, cần mạng).
Cập nhật từ danh sách phát khác: `python tools/fetch_playlist.py "<link danh sách phát>"` (cần `GOOGLE_API_KEY` có bật YouTube Data API v3),
rồi chỉnh tên bài/nhóm trong `public/js/video.js`. Xem hết video lần đầu bé được 1 sao.

## Toán › Đếm số lượng
Menu Toán → Đếm số lượng → chọn mức (Dễ 1–5, Vừa 3–10, Khó 8–20). Mỗi lượt 8 câu: đếm vật (bấm từng vật hoặc bấm "Đếm giúp bé") rồi chọn số đúng.
Dữ liệu (vật, hình, tên) nằm trong `public/js/math.js`; âm thanh tạo bằng `python tools/generate_audio_google.py --set math`.

## Toán › So sánh
11 bài: lớn–bé, cao–thấp, dài–ngắn, nặng–nhẹ (cái cân nghiêng khi trả lời đúng), nhiều–ít, số lớn–số bé; và tìm "nhất" khi so sánh 3 vật
(lớn nhất–nhỏ nhất, cao nhất–thấp nhất, dài nhất–ngắn nhất, nặng nhất–nhẹ nhất, số lớn nhất–bé nhất). Dữ liệu và câu hỏi nằm trong `public/js/math.js` (mục `CMP`).

## Toán › Phép cộng
9 bài: cộng 1 chữ số (phạm vi 5 – hình ảnh; phạm vi 10 và cộng qua 10 – ô mười), 2 chữ số (tròn chục, không nhớ, có nhớ – khối chục và đơn vị),
3 chữ số (tròn trăm, không nhớ, có nhớ – cột dọc). Mỗi câu có nút "Xem cách làm" (từng bước, có nhớ). Dữ liệu và cách sinh bài nằm trong `public/js/add.js`.

## Kiểm tra trước khi đẩy lên GitHub
`python tools/check_site.py` — kiểm tra mọi file JS có đủ và khớp phiên bản (bắt lỗi cập nhật thiếu file làm trang kẹt ở màn hình đăng nhập).
