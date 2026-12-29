# PHIẾU NỘP BÀI – HACKATHON 01

- **Mã đề:** 03
- **Họ và tên:** Phạm Công Thành
- **Lớp:** K24-HCM-CNTT1
- **Link repository GitHub:** https://github.com/re-java-wed-application-phamcongthanh/K24-HCM-CNTT1_AIDD_Hackathon01
- **Hệ điều hành:** Windows
- **Phiên bản Java, Node.js:** Java 21.0.12.1 (compile target Java 17), Node.js v22.18.0

---

## 1. Tài liệu chuẩn bị trước khi giao việc cho agent (mục 4.5)

Ghi đường dẫn các tệp quy ước dự án, đặc tả và kế hoạch trong repository (giảng viên chấm trực tiếp trên các tệp này). Ghi rõ tệp và mục chứa quyết định của bạn về trường hợp học viên vắng mặt (mục 4.3):

```text
- Quy ước dự án cho agent: AGENTS.md
- Đặc tả kỹ thuật: docs/spec.md
- Kế hoạch triển khai theo từng bước: docs/plan.md
- Quy tắc tự quyết về học viên vắng mặt (mục 4.3): docs/spec.md -> Mục "4.2. Quy tắc tự quyết: Học viên vắng mặt (No-show)"
```

---

## 2. Bằng chứng chạy thật – mục 4.1 (Thứ tự danh sách, lọc theo loại lớp, check-in)

Ghi đầu vào và kết quả chạy thật: ca thành công và ca lỗi (VD: thứ tự danh sách sau khi sửa, lọc loại lớp, loại sai, check-in đúng ngày, check-in khác ngày, check-in buổi không tồn tại).

```shell
curl.exe -s "http://localhost:8080/api/bookings"
curl.exe -s "http://localhost:8080/api/bookings?status=BOOKED&category=YOGA"
curl.exe -s -w "\nHTTP %{http_code}\n" "http://localhost:8080/api/bookings?category=PILATES"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/1/check-in"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/2/check-in"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/1/check-in"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST "http://localhost:8080/api/bookings/999/check-in"
```

```text
- Thứ tự danh sách (3 buổi đầu): #18 2026-11-12 08:00, #17 2026-11-20 18:00, #16 2026-11-28 09:00
- Lọc kết hợp status=BOOKED & category=YOGA: #1 2026-12-22 07:00, #8 2026-12-25 19:00, #9 2026-12-27 08:00, #21 2026-12-30 12:00
- Lọc loại lớp sai (category=PILATES): HTTP 400 -> {"error":"Invalid category filter"}
- Check-in #1 (2026-12-22 = TODAY, BOOKED): HTTP 200 -> status="CHECKED_IN"
- Check-in #2 (2026-12-24 != TODAY): HTTP 409 -> {"error":"Check-in is only allowed on the session date"}
- Check-in #1 lần 2 (đã CHECKED_IN): HTTP 409 -> {"error":"Only BOOKED sessions can be checked in"}
- Check-in #999 (không tồn tại): HTTP 404 -> {"error":"Booking not found"}
```

---

## 3. Bằng chứng chạy thật – mục 4.2 (Đổi lịch và lịch sử)

Ghi các ca: đổi sang từng khung giờ (có ca làm tròn phí), trùng giờ HLV, buổi nối tiếp đúng giờ kết thúc, đổi lần 3, ngày hoặc giờ mới sai, buổi hôm nay, xem lịch sử.

```shell
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8080/api/bookings/8/reschedule -H "Content-Type: application/json" -d "{\"newDate\":\"2026-12-26\",\"newStartTime\":\"07:00\"}"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8080/api/bookings/8/reschedule -H "Content-Type: application/json" -d "{\"newDate\":\"2026-12-26\",\"newStartTime\":\"12:00\"}"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8080/api/bookings/8/reschedule -H "Content-Type: application/json" -d "{\"newDate\":\"2026-12-26\",\"newStartTime\":\"17:00\"}"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8080/api/bookings/7/reschedule -H "Content-Type: application/json" -d "{\"newDate\":\"2026-12-26\",\"newStartTime\":\"18:00\"}"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8080/api/bookings/5/reschedule -H "Content-Type: application/json" -d "{\"newDate\":\"2026-12-23\",\"newStartTime\":\"10:00\"}"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8080/api/bookings/5/reschedule -H "Content-Type: application/json" -d "{\"newDate\":\"2026-12-23\",\"newStartTime\":\"10:30\"}"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8080/api/bookings/2/reschedule -H "Content-Type: application/json" -d "{\"newDate\":\"2027-01-05\",\"newStartTime\":\"09:00\"}"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8080/api/bookings/2/reschedule -H "Content-Type: application/json" -d "{\"newDate\":\"2026-12-25\",\"newStartTime\":\"09:15\"}"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8080/api/bookings/3/reschedule -H "Content-Type: application/json" -d "{\"newDate\":\"2026-12-25\",\"newStartTime\":\"09:00\"}"
curl.exe -s -w "\nHTTP %{http_code}\n" http://localhost:8080/api/bookings/8
```

```text
- Đổi #8 (185.000) sang 2026-12-26 07:00 (<12:00, 10% = 18.500 -> làm tròn): HTTP 200 -> fee=19000, rescheduleCount=1, rescheduleFee=19000
- Đổi #8 sang 2026-12-26 12:00 (12:00..16:59, 20%): HTTP 200 -> fee=37000, rescheduleCount=2, rescheduleFee=56000
- Đổi #8 lần 3 sang 17:00: HTTP 409 -> {"error":"Maximum reschedule limit (2) reached"}
- Đổi #7 (HLV 6, 175.000) sang 2026-12-26 18:00 (trùng giờ #6 đang CANCELLED, >=17:00 30% = 52.500 -> 53.000): HTTP 200 -> fee=53000 (buổi CANCELLED không chặn)
- Đổi #5 (HLV 4) sang 2026-12-23 10:00 (trùng #4 09:00-10:30): HTTP 409 -> {"error":"The trainer already has a session at the new time"}
- Đổi #5 sang 2026-12-23 10:30 (nối tiếp đúng giờ kết thúc #4): HTTP 200 -> fee=22000, endTime="12:00"
- Ngày mới > 7 ngày (#2 -> 2027-01-05): HTTP 400 -> {"error":"newDate must be at most 7 days after the current session date"}
- Giờ mới sai phút (#2 -> 09:15): HTTP 400 -> {"error":"newStartTime must start on the hour or half hour"}
- Buổi hôm nay (#3, 2026-12-22): HTTP 409 -> {"error":"Reschedule must be at least 1 day before the session"}
- Xem lịch sử #8 (GET /api/bookings/8): HTTP 200 -> history có 2 bản ghi (2026-12-25 19:00 -> 2026-12-26 07:00 phí 19000; 2026-12-26 07:00 -> 2026-12-26 12:00 phí 37000)
```

---

## 4. Bằng chứng chạy thật – mục 4.3 (Huỷ buổi và báo cáo)

Ghi các ca: MEMBER huỷ báo trước 1–2 ngày, huỷ đúng ngày tập, báo trước từ 3 ngày, GYM huỷ buổi đã đổi lịch, bên huỷ sai, huỷ buổi đã check-in, học viên vắng mặt (theo quyết định của bạn), báo cáo một tháng, báo cáo sai tham số.

```shell
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8080/api/bookings/4/cancel -H "Content-Type: application/json" -d "{\"cancelledBy\":\"MEMBER\"}"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8080/api/bookings/3/cancel -H "Content-Type: application/json" -d "{\"cancelledBy\":\"MEMBER\"}"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8080/api/bookings/19/cancel -H "Content-Type: application/json" -d "{\"cancelledBy\":\"MEMBER\"}"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8080/api/bookings/9/cancel -H "Content-Type: application/json" -d "{\"cancelledBy\":\"GYM\"}"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8080/api/bookings/10/cancel -H "Content-Type: application/json" -d "{\"cancelledBy\":\"TRAINER\"}"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8080/api/bookings/11/cancel -H "Content-Type: application/json" -d "{\"cancelledBy\":\"MEMBER\"}"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8080/api/bookings/4/reschedule -H "Content-Type: application/json" -d "{\"newDate\":\"2026-12-25\",\"newStartTime\":\"09:00\"}"
curl.exe -s -w "\nHTTP %{http_code}\n" -X POST http://localhost:8080/api/bookings/14/no-show
curl.exe -s -w "\nHTTP %{http_code}\n" "http://localhost:8080/api/reports/monthly?month=2026-11"
curl.exe -s -w "\nHTTP %{http_code}\n" "http://localhost:8080/api/reports/monthly?month=2026-13"
```

```text
- MEMBER huỷ #4 (2026-12-23, báo trước 1 ngày, giá 220.000): HTTP 200 -> status="CANCELLED", cancelFee=66000, refundAmount=154000, cancelledBy="MEMBER", cancelledDate="2026-12-22"
- MEMBER huỷ #3 (2026-12-22, đúng ngày tập, giá 300.000): HTTP 200 -> status="CANCELLED", cancelFee=150000, refundAmount=150000
- MEMBER huỷ #19 (2026-12-29, báo trước 7 ngày, giá 250.000): HTTP 200 -> status="CANCELLED", cancelFee=0, refundAmount=250000
- GYM huỷ #9 (giá 150.000, đã trả rescheduleFee=45.000): HTTP 200 -> status="CANCELLED", cancelFee=0, refundAmount=195000, cancelledBy="GYM"
- Bên huỷ sai (#10, cancelledBy="TRAINER"): HTTP 400 -> {"error":"cancelledBy must be MEMBER or GYM"}
- Huỷ buổi đã CHECKED_IN (#11): HTTP 409 -> {"error":"Only BOOKED sessions can be cancelled"}
- Đổi lịch buổi đã CANCELLED (#4): HTTP 409 -> {"error":"Only BOOKED sessions can be rescheduled"}
- Học viên vắng mặt #14 (2026-12-19 < 2026-12-22, giá 250.000): HTTP 200 -> status="CANCELLED", cancelledBy="MEMBER", cancelFee=250000, refundAmount=0, cancelledDate="2026-12-22"
- Báo cáo tháng 2026-11: HTTP 200 -> YOGA (checkedIn=1, cancelled=0, revenue=150000), BOXING (checkedIn=1, cancelled=0, revenue=220000), FITNESS (checkedIn=0, cancelled=1, revenue=150000)
- Báo cáo sai tham số (month=2026-13): HTTP 400 -> {"error":"month is not a valid calendar month"}
```

---

## 5. Phản biện mã agent – mục 4.4 (`sample-agent.diff`)

| STT | Đoạn mã lỗi | Hậu quả khi chạy thật (ví dụ bằng dữ liệu mẫu) | Cách sửa đúng |
|---|---|---|---|
| 1 | `BookingService.checkInBooking`: `Booking booking = bookingRepository.findById(bookingId).orElse(null); if (booking == null \|\| booking.getStatus() != BookingStatus.BOOKED) { throw new ApiException(HttpStatus.CONFLICT, "Only BOOKED sessions can be checked in"); }` | Khi buổi tập không tồn tại, API trả về HTTP `409 Conflict` thay vì `404 Not Found`. Ví dụ gọi `POST /api/bookings/999/check-in` (ID `999` không có trong `init.sql`) sẽ trả về `409` với `"Only BOOKED sessions can be checked in"` thay vì `404`. | Dùng `findBooking(bookingId)` (hoặc `.orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Booking not found"))`) trước khi kiểm tra `booking.getStatus() != BookingStatus.BOOKED`. |
| 2 | `BookingService.rescheduleBooking`: `bookingRepository.findByTrainerIdAndSessionDate(trainer.getId(), newDate)` (lấy tất cả trạng thái kể cả `CANCELLED`). | Buổi đã huỷ (`CANCELLED`) vẫn chặn đổi lịch của buổi khác cùng HLV. Ví dụ trong `init.sql`, HLV 6 (`Dang Mai Linh`) có buổi `#6` ngày `2026-12-26` lúc `18:00` đang ở trạng thái `CANCELLED`; nếu đổi lịch buổi `#7` (HLV 6) sang `2026-12-26` lúc `18:00`, hệ thống báo lỗi `409` trùng giờ HLV dù buổi `#6` đã huỷ. | Dùng `bookingRepository.findByTrainerIdAndSessionDateAndStatusIn(trainer.getId(), newDate, ACTIVE_STATUSES)` với `ACTIVE_STATUSES = List.of(BookingStatus.BOOKED, BookingStatus.CHECKED_IN)`. |
| 3 | `BookingService.rescheduleBooking`: `int fee = Math.round(booking.getPrice() * percent / 100 / 1000) * 1000;` (chia số nguyên `int` trước khi gọi `Math.round`). | Phép chia nguyên cắt bỏ phần lẻ dưới `1.000` đồng (kể cả phần lẻ `>= 500` đồng) nên không làm tròn lên theo quy định. Ví dụ đổi lịch buổi `#8` (giá `185.000`) sang `07:00` (mức `10%`): `185000 * 10 / 100 / 1000 = 18`, ra phí `18.000` VND thay vì làm tròn `18.500 -> 19.000` VND. | Tính bằng số thực trước khi làm tròn hoặc dùng công thức làm tròn nghìn đồng: `int fee = (int) (((Math.round(booking.getPrice() * (percent / 100.0)) + 500) / 1000) * 1000);`. |

---

## 6. Git, phạm vi sửa và build (mục 4.5)

Dán kết quả `git log --oneline`, `git diff --stat <commit đầu> HEAD`, `git status` và `npm run build` (trong `frontend/`). Ghi 1–2 câu nhận xét: có tệp nào bị sửa ngoài phạm vi không.

```text
$ git log --oneline
(HEAD) Hoàn thiện phiếu nộp bài submission.md và phản biện mã agent (4.4, 4.5)
95c2ee1 Thêm huỷ buổi, xử lý vắng mặt, báo cáo tháng, giao diện và kiểm thử (4.3)
181d4c9 Thêm chức năng đổi lịch tính phí và lưu lịch sử (4.2)
72fe1bf Sửa thứ tự danh sách, thêm lọc theo loại lớp và check-in (4.1)
69a88b7 Thêm quy ước dự án, đặc tả nghiệp vụ và kế hoạch triển khai
2044423 Khởi tạo mã nguồn starter-kit gốc

$ git diff --stat 2044423 HEAD
 AGENTS.md                                          |  26 ++
 docs/plan.md                                       |  41 +++
 docs/spec.md                                       |  92 +++++
 fitslot-booking/backend/build.gradle               |   5 +-
 .../com/fitslot/controller/BookingController.java  |  40 ++-
 .../com/fitslot/controller/ReportController.java   |  26 ++
 .../java/com/fitslot/dto/CancelBookingRequest.java |   9 +
 .../java/com/fitslot/dto/MonthlyReportRow.java     |  23 ++
 .../com/fitslot/dto/RescheduleBookingRequest.java  |  13 +
 .../main/java/com/fitslot/model/RescheduleLog.java |  69 ++++
 .../com/fitslot/repository/BookingRepository.java  |   4 +-
 .../repository/RescheduleLogRepository.java        |  10 +
 .../java/com/fitslot/service/BookingService.java   | 234 ++++++++++++-
 .../com/fitslot/service/BookingServiceTest.java    | 207 +++++++++++
 fitslot-booking/frontend/index.html                |   5 +
 fitslot-booking/frontend/src/App.jsx               | 378 ++++++++++++++++++++-
 fitslot-booking/frontend/src/api/bookingsApi.js    |  49 ++-
 fitslot-booking/frontend/src/styles.css            |  67 +++-
 fitslot-booking/package.json                       |   9 +
 fitslot-booking/scripts/dev.mjs                    |  44 +++
 submission.md                                      |  (đã cập nhật đầy đủ)

$ git status
On branch master
nothing to commit, working tree clean

$ npm run build (frontend/)
vite v5.4.21 building for production...
✓ 32 modules transformed.
dist/index.html                   0.76 kB │ gzip:  0.49 kB
dist/assets/index-1TIUIHsG.css    1.76 kB │ gzip:  0.76 kB
dist/assets/index-tKDJe1Ax.js   154.88 kB │ gzip: 49.57 kB
✓ built in 673ms

Nhận xét phạm vi sửa: Không có tệp nào bị sửa ngoài phạm vi. Các tệp sample-agent.diff, database/init.sql, .env và thư mục build/node_modules/.gradle đều giữ nguyên/không bị commit; chỉ sửa các tệp tài liệu, backend, frontend và submission.md đúng theo yêu cầu đề bài.
```
