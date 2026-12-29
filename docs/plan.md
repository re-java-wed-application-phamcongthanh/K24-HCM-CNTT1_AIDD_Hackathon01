# Kế hoạch triển khai FitSlot (Đề 03)

## Bước 1: Chuẩn bị & tài liệu (Commit 1 & 2)
- Commit 1: `chore: initial starter-kit` (mã nguồn gốc chưa chỉnh sửa).
- Tạo `AGENTS.md`, `docs/spec.md`, `docs/plan.md`.
- Commit 2: `docs: add conventions, specification, and plan`.
- **Cách kiểm**: `git log --oneline` có đủ 2 commit, `docs/spec.md` có đủ biên, phạm vi không làm, và mục quy tắc tự quyết vắng mặt.

## Bước 2: Chức năng 4.1 – Thứ tự danh sách, lọc loại lớp & Check-in
- Backend:
  - Sửa `BookingRepository` dùng `findAllByOrderBySessionDateAscStartTimeAscIdAsc()`.
  - Cập nhật `BookingService.listBookings(status, category)` và `BookingController` nhận thêm `category`, validate `400` nếu sai.
  - Thêm `POST /api/bookings/{id}/check-in` (`404` nếu không có, `409` nếu không phải `BOOKED` hoặc `sessionDate != TODAY`).
- Frontend:
  - Thêm dropdown lọc loại lớp (`YOGA`, `BOXING`, `FITNESS`) và nút `Check-in` trên mỗi dòng `BOOKED`.
- **Cách kiểm**: Chạy `init.sql`, chạy Backend + Frontend, test `GET /api/bookings` (kiểm #18 lên đầu, #12 không đứng đầu), lọc kết hợp, `category=INVALID` → `400`, check-in #1 (`2026-12-22`) → `200`, check-in #2 (`2026-12-24`) → `409`, check-in `999` → `404`.
- Commit 3: `feat: fix booking order, add category filter and check-in`.

## Bước 3: Chức năng 4.2 – Đổi lịch có tính phí & lưu lịch sử
- Backend:
  - Tạo entity `RescheduleLog` (`reschedule_logs`), `RescheduleLogRepository`, `RescheduleBookingRequest`.
  - Cài đặt `rescheduleBooking` và `getBookingHistory` (`POST /api/bookings/{id}/reschedule`, `GET /api/bookings/{id}/reschedules`).
  - Dùng `ACTIVE_STATUSES` (`BOOKED`, `CHECKED_IN`) khi kiểm tra trùng giờ HLV, dùng phép tính làm tròn nghìn đồng chính xác.
- Frontend:
  - Thêm nút `Đổi lịch` (form nhập `newDate`, `newStartTime`) và nút/khung xem `Lịch sử` cho từng buổi.
- **Cách kiểm**: Test đổi #8 sang `07:00` (phí `19.000`), đổi sang `12:00` và `16:30` (20%), đổi sang `17:00` (30%), trùng giờ HLV (`409`), nối tiếp đúng giờ kết thúc (`200`), buổi `CANCELLED` không chặn, đổi lần 3 (`409`), sai ngày/giờ (`400`), buổi hôm nay (`409`), tải lại trang vẫn thấy lịch sử.
- Commit 4: `feat: add booking reschedule with fee calculation and history`.

## Bước 4: Chức năng 4.3 – Huỷ buổi, vắng mặt & báo cáo theo tháng
- Backend:
  - Tạo `CancelBookingRequest`, `MonthlyReportRow`.
  - Cài đặt `POST /api/bookings/{id}/cancel`, `POST /api/bookings/{id}/no-show`, và `GET /api/reports/monthly?month=YYYY-MM`.
- Frontend:
  - Thêm thao tác `Huỷ buổi` (chọn `MEMBER` / `GYM`), nút `Vắng mặt` (cho buổi `BOOKED` quá ngày), và khu vực `Báo cáo theo tháng` (`YYYY-MM`).
- **Cách kiểm**: Test MEMBER huỷ báo trước 1–2 ngày (30%), đúng ngày (50%), >=3 ngày (0%), GYM huỷ hoàn cả phí đổi lịch, `cancelledBy` sai (`400`), buổi `CHECKED_IN` (`409`), vắng mặt #14 (`cancelFee = 250000`, `refundAmount = 0`), báo cáo `2026-11` và `2026-12`, tham số `month` sai (`400`), `npm run build` thành công.
- Commit 5: `feat: add cancel, no-show handling, and monthly report`.

## Bước 5: Hoàn thiện `submission.md` & kiểm tra cuối
- Ghi đầy đủ bằng chứng chạy thật (4.1, 4.2, 4.3), bảng phản biện `sample-agent.diff` (4.4), `git log --oneline`, `git diff --stat`, `git status`, `npm run build`.
- Commit 6: `docs: complete submission evidence and agent diff review`.

