# Đặc tả kỹ thuật FitSlot Booking (Đề 03)

## 1. Quy ước nền
- `TODAY`: đọc từ `FITSLOT_TODAY` (`2026-12-22`).
- Giờ mở cửa: `06:00` – `22:00`. Phút bắt đầu chỉ nhận `00` hoặc `30`. `endTime = startTime + trainer.sessionMinutes` (`60` hoặc `90` phút) và `endTime <= 22:00`.
- Trùng giờ HLV: hai buổi cùng `trainer_id` và `session_date` bị trùng khi `startA < endB && startB < endA`. Chỉ buổi `BOOKED` và `CHECKED_IN` giữ giờ; `CANCELLED` không giữ giờ.
- Làm tròn tiền đến nghìn đồng: `(amount + 500) / 1000 * 1000` (phần lẻ `>= 500` làm tròn lên, `< 500` bỏ).

## 2. Chức năng 4.1: Thứ tự danh sách, lọc theo loại lớp & Check-in
### 2.1. Sửa thứ tự danh sách (`GET /api/bookings`)
- Sắp xếp tăng dần theo: `sessionDate ASC`, `startTime ASC`, `id ASC` (kể cả khi lọc theo `status` hoặc `category`).
### 2.2. Lọc theo loại lớp (`GET /api/bookings?status=...&category=...`)
- Tham số `category` (tùy chọn): `YOGA`, `BOXING`, `FITNESS`. Kết hợp đồng thời với `status`.
- Nếu `category` không rỗng và không thuộc 3 giá trị trên → `400 Bad Request`.
- Giao diện: thêm ô chọn loại lớp cạnh ô chọn trạng thái.
### 2.3. Check-in (`POST /api/bookings/{id}/check-in`)
- Không tồn tại `id` → `404`.
- Trạng thái khác `BOOKED` (`CHECKED_IN`, `CANCELLED`) → `409`.
- `sessionDate != TODAY` (hôm nay) → `409`.
- Hợp lệ: đổi `status = CHECKED_IN`, lưu DB, trả về `{ "booking": ... }`.
- Giao diện: nút `Check-in` cho buổi `BOOKED` (hoặc hiển thị rõ ràng và báo lỗi nếu bấm sai ngày, tốt nhất cho phép bấm hoặc disable có giải thích; để dễ kiểm thử, nút `Check-in` hiển thị trên các buổi `BOOKED`).

## 3. Chức năng 4.2: Đổi lịch có tính phí & lưu lịch sử
- Endpoint:
  - `POST /api/bookings/{id}/reschedule` với body `{ "newDate": "YYYY-MM-DD", "newStartTime": "HH:mm" }`.
  - `GET /api/bookings/{id}` (hoặc `GET /api/bookings/{id}/reschedules`) trả về `{ "booking": ..., "history": [...] }`.
- Kiểm tra theo thứ tự:
  1. Không tồn tại `id` → `404`.
  2. `status != BOOKED` → `409`.
  3. `sessionDate <= TODAY` (buổi hôm nay hoặc đã qua) → `409`.
  4. `newDate` sai định dạng `YYYY-MM-DD` hoặc không phải ngày hợp lệ, hoặc `newDate <= TODAY`, hoặc `newDate > sessionDate + 7 ngày` → `400`.
  5. `newStartTime` sai định dạng `HH:mm`, phút khác `00`/`30`, bắt đầu trước `06:00` hoặc kết thúc sau `22:00` → `400`.
  6. `newDate == sessionDate && newStartTime == startTime` → `400`.
  7. `rescheduleCount >= 2` → `409`.
  8. Trùng giờ HLV với buổi khác (`id != current.id`) đang `BOOKED` hoặc `CHECKED_IN` trong ngày `newDate` → `409`. Buổi `CANCELLED` không chặn.
- Tính phí đổi lịch (theo `newStartTime`, trên `booking.price`):
  - `< 12:00`: `10%`
  - `12:00` đến `< 17:00`: `20%`
  - `>= 17:00`: `30%`
  - Làm tròn đến nghìn đồng.
- Cập nhật & lưu lịch sử:
  - Cập nhật `sessionDate`, `startTime`, `rescheduleCount + 1`, `rescheduleFee + fee`.
  - Lưu bản ghi vào bảng `reschedule_logs` (`booking_id`, `old_date`, `old_start_time`, `new_date`, `new_start_time`, `fee`, `created_at = TODAY`).
  - Trả về `{ "booking": ..., "fee": ..., "history": [...] }`.
- Giao diện: nút `Đổi lịch` (mở form/modal nhập `newDate`, `newStartTime`) và nút/khu vực xem `Lịch sử` đổi lịch của từng buổi; tải lại trang dữ liệu vẫn còn.

## 4. Chức năng 4.3: Huỷ buổi, quy tắc tự quyết (vắng mặt) & báo cáo theo tháng
### 4.1. Huỷ buổi (`POST /api/bookings/{id}/cancel`)
- Body: `{ "cancelledBy": "MEMBER" | "GYM" }`.
- Không tồn tại `id` → `404`.
- `status != BOOKED` → `409`.
- `cancelledBy` thiếu hoặc khác `MEMBER`/`GYM` → `400`.
- `daysNotice = ChronoUnit.DAYS.between(TODAY, sessionDate)`:
  - Nếu `MEMBER` huỷ:
    - `daysNotice >= 3`: `cancelFee = 0` (`0%`)
    - `daysNotice == 1` hoặc `2`: `cancelFee = round1000(price * 30%)`
    - `daysNotice == 0`: `cancelFee = round1000(price * 50%)`
    - (Nếu `sessionDate < TODAY`, không dùng thao tác huỷ thông thường mà dùng thao tác vắng mặt bên dưới, hoặc nếu huỷ thì `409` để tách bạch rõ với quy tắc vắng mặt).
    - `refundAmount = price - cancelFee` (phí đổi lịch không hoàn).
  - Nếu `GYM` huỷ:
    - `cancelFee = 0`
    - `refundAmount = price + rescheduleFee` (hoàn cả phí đổi lịch đã trả).
- Cập nhật: `status = CANCELLED`, `cancelledBy`, `cancelledDate = TODAY`, `cancelFee`, `refundAmount`.
- Sau khi `CANCELLED`, các thao tác check-in, đổi lịch, huỷ lại đều → `409`.

### 4.2. Quy tắc tự quyết: Học viên vắng mặt (No-show)
- **Câu hỏi đặt ra**: Với các buổi tập đã qua ngày (`sessionDate < TODAY`) nhưng trạng thái vẫn là `BOOKED` và chưa check-in (ví dụ buổi #14 ngày `2026-12-19` khi `TODAY = 2026-12-22`), hệ thống xử lý thế nào? Có tính phí không, tính bao nhiêu, chuyển sang trạng thái nào, và thực hiện bằng thao tác nào?
- **Quyết định**:
  - **Thao tác xử lý**: Bổ sung endpoint `POST /api/bookings/{id}/no-show` và nút **"Vắng mặt"** trên giao diện cho các buổi `BOOKED` có `sessionDate < TODAY`.
  - **Trạng thái chuyển sang**: `CANCELLED` với `cancelledBy = MEMBER`, `cancelledDate = TODAY`.
  - **Phí phạt & hoàn tiền**: Tính phí phạt **100% giá buổi** (`cancelFee = price`), **tiền hoàn = 0** (`refundAmount = 0`), phí đổi lịch (nếu có) không hoàn.
  - **Kiểm tra hợp lệ**: Không tồn tại → `404`; trạng thái khác `BOOKED` → `409`; `sessionDate >= TODAY` (chưa qua ngày tập) → `409`.
- **Lý do**:
  - Học viên đặt lịch và giữ giờ HLV nhưng không đến tập và không báo huỷ trước nên phòng tập chịu chi phí giữ slot HLV; do đó học viên mất 100% tiền buổi (`refundAmount = 0`).
  - Chuyển sang `CANCELLED` giúp thống kê báo cáo tháng ghi nhận chính xác doanh thu (`price + rescheduleFee - 0`) mà không cần thay đổi cấu trúc 3 trạng thái gốc của bảng báo cáo (`CHECKED_IN`, `CANCELLED`, `BOOKED`).
- **Ca kiểm (Test case)**:
  - Đầu vào: `POST /api/bookings/14/no-show` (buổi #14 ngày `2026-12-19 < 2026-12-22`, giá `250.000`, `BOOKED`).
  - Kết quả mong đợi: HTTP `200`, `status = CANCELLED`, `cancelledBy = MEMBER`, `cancelledDate = 2026-12-22`, `cancelFee = 250000`, `refundAmount = 0`. Sau đó gọi lại `check-in` hoặc `reschedule` cho #14 → `409`.

### 4.3. Báo cáo theo tháng (`GET /api/reports/monthly?month=YYYY-MM`)
- `month` bắt buộc đúng định dạng `YYYY-MM` (tháng `01`–`12`); thiếu hoặc sai → `400`.
- Lọc các buổi có `sessionDate` thuộc tháng `month`, nhóm theo đủ 3 loại `YOGA`, `BOXING`, `FITNESS` (loại không có buổi trả về `0`).
- Mỗi loại trả về: `category`, `checkedInCount`, `cancelledCount`, `revenue`.
- `revenue` = tổng `(price + rescheduleFee - refundAmount)` của các buổi `CHECKED_IN` và `CANCELLED` (không tính `BOOKED`).
- Giao diện: có khu vực chọn tháng (`YYYY-MM`) và bảng hiển thị báo cáo 3 loại lớp.

## 5. Phạm vi KHÔNG làm
- Không làm xác thực/đăng nhập người dùng (ứng dụng nội bộ lễ tân).
- Không sửa `FITSLOT_TODAY` mặc định (`2026-12-22`) hay `sample-agent.diff`.
- Không sửa logic cốt lõi tạo mới `POST /api/bookings` và `GET /api/trainers` ngoài việc giữ tương thích.
- Không thêm chức năng thanh toán online, gửi email/SMS, hoặc xoá cứng buổi tập khỏi CSDL.

