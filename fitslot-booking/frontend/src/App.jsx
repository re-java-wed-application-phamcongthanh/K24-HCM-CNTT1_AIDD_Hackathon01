import { useEffect, useState } from "react";
import {
  cancelBooking,
  checkInBooking,
  createBooking,
  fetchBookingDetail,
  fetchBookings,
  fetchHealth,
  fetchMonthlyReport,
  fetchTrainers,
  markNoShow,
  rescheduleBooking,
} from "./api/bookingsApi";

const INITIAL_FORM = {
  trainerId: "1",
  memberName: "",
  sessionDate: "2026-12-24",
  startTime: "09:00",
};

const STATUS_LABELS = {
  BOOKED: "Đã đặt",
  CHECKED_IN: "Đã đến tập",
  CANCELLED: "Đã huỷ",
};

const CATEGORY_LABELS = {
  YOGA: "Yoga",
  BOXING: "Boxing",
  FITNESS: "Thể hình",
};

const money = (value) => `${Number(value || 0).toLocaleString("vi-VN")} VND`;

function validateStartTime(rawTime, sessionMinutes = 60) {
  if (!/^\d{2}:\d{2}$/.test(rawTime || "")) {
    return "Giờ bắt đầu phải đúng định dạng HH:mm";
  }
  const [hour, minute] = rawTime.split(":").map(Number);
  if (minute !== 0 && minute !== 30) {
    return "Giờ bắt đầu chỉ được chọn phút :00 hoặc :30";
  }
  const startTotal = hour * 60 + minute;
  const endTotal = startTotal + sessionMinutes;
  if (startTotal < 6 * 60 || endTotal > 22 * 60) {
    return `Buổi tập (${sessionMinutes} phút) phải bắt đầu từ 06:00 và kết thúc không quá 22:00`;
  }
  return null;
}

function addDays(isoDate, days) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export default function App() {
  const [today, setToday] = useState("...");
  const [trainers, setTrainers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [filters, setFilters] = useState({ status: "", category: "" });
  const [banner, setBanner] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleForm, setRescheduleForm] = useState({ newDate: "", newStartTime: "" });
  const [historyDetail, setHistoryDetail] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelBy, setCancelBy] = useState("MEMBER");
  const [reportMonth, setReportMonth] = useState("2026-12");
  const [reportData, setReportData] = useState(null);

  async function refreshList(nextFilters = filters) {
    try {
      const [healthData, bookingsData] = await Promise.all([fetchHealth(), fetchBookings(nextFilters)]);
      setToday(healthData.today);
      setBookings(bookingsData.bookings);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function refreshReport(targetMonth = reportMonth) {
    try {
      const data = await fetchMonthlyReport(targetMonth);
      setReportData(data);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  useEffect(() => {
    refreshList();
    refreshReport();
    fetchTrainers()
      .then((data) => setTrainers(data.trainers))
      .catch((err) => setBanner({ type: "err", text: err.message }));
  }, []);

  async function handleCreate(event) {
    event.preventDefault();
    const trimmedName = form.memberName.trim();
    if (!trimmedName) {
      setBanner({ type: "err", text: "Vui lòng nhập tên học viên" });
      return;
    }
    if (trimmedName.length > 100) {
      setBanner({ type: "err", text: "Tên học viên tối đa 100 ký tự" });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.sessionDate)) {
      setBanner({ type: "err", text: "Vui lòng chọn ngày tập hợp lệ" });
      return;
    }
    if (today !== "..." && form.sessionDate < today) {
      setBanner({ type: "err", text: `Ngày tập không được nhỏ hơn ngày hệ thống (${today})` });
      return;
    }
    const selectedTrainer = trainers.find((t) => String(t.id) === String(form.trainerId));
    const timeErr = validateStartTime(form.startTime, selectedTrainer?.sessionMinutes || 60);
    if (timeErr) {
      setBanner({ type: "err", text: timeErr });
      return;
    }
    try {
      const data = await createBooking({ ...form, memberName: trimmedName, trainerId: Number(form.trainerId) });
      setBanner({ type: "ok", text: `Đã đặt buổi #${data.booking.id}` });
      setForm(INITIAL_FORM);
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  function changeFilter(field, value) {
    const next = { ...filters, [field]: value };
    setFilters(next);
    refreshList(next);
  }

  async function handleCheckIn(bookingId) {
    try {
      await checkInBooking(bookingId);
      setBanner({ type: "ok", text: `Đã check-in buổi #${bookingId}` });
      await Promise.all([refreshList(), refreshReport()]);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  function openReschedule(booking) {
    setCancelTarget(null);
    setRescheduleTarget(booking);
    setRescheduleForm({ newDate: booking.sessionDate, newStartTime: booking.startTime });
  }

  async function handleRescheduleSubmit(event) {
    event.preventDefault();
    if (!rescheduleTarget) return;
    if (today !== "..." && rescheduleTarget.sessionDate <= today) {
      setBanner({ type: "err", text: "Chỉ được đổi lịch trước ngày tập ít nhất 1 ngày" });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rescheduleForm.newDate)) {
      setBanner({ type: "err", text: "Vui lòng chọn ngày mới hợp lệ" });
      return;
    }
    if (today !== "..." && rescheduleForm.newDate <= today) {
      setBanner({ type: "err", text: `Ngày mới phải sau ngày hệ thống (${today})` });
      return;
    }
    const maxDate = addDays(rescheduleTarget.sessionDate, 7);
    if (rescheduleForm.newDate > maxDate) {
      setBanner({ type: "err", text: `Ngày mới không được quá 7 ngày sau ngày tập hiện tại (tối đa ${maxDate})` });
      return;
    }
    const timeErr = validateStartTime(rescheduleForm.newStartTime, rescheduleTarget.trainer?.sessionMinutes || 60);
    if (timeErr) {
      setBanner({ type: "err", text: timeErr });
      return;
    }
    if (
      rescheduleForm.newDate === rescheduleTarget.sessionDate &&
      rescheduleForm.newStartTime === rescheduleTarget.startTime
    ) {
      setBanner({ type: "err", text: "Ngày và giờ mới trùng với lịch hiện tại" });
      return;
    }
    try {
      const data = await rescheduleBooking(rescheduleTarget.id, rescheduleForm);
      setBanner({
        type: "ok",
        text: `Đã đổi lịch buổi #${rescheduleTarget.id} (phí lần này: ${money(data.fee)})`,
      });
      setRescheduleTarget(null);
      setHistoryDetail({ booking: data.booking, history: data.history });
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleViewHistory(bookingId) {
    try {
      const data = await fetchBookingDetail(bookingId);
      setHistoryDetail(data);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleCancelSubmit(event) {
    event.preventDefault();
    if (!cancelTarget) return;
    try {
      const data = await cancelBooking(cancelTarget.id, cancelBy);
      const b = data.booking;
      setBanner({
        type: "ok",
        text: `Đã huỷ buổi #${b.id} (${b.cancelledBy}) · Phí phạt: ${money(b.cancelFee)} · Hoàn: ${money(b.refundAmount)}`,
      });
      setCancelTarget(null);
      await Promise.all([refreshList(), refreshReport()]);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleNoShow(bookingId) {
    try {
      const data = await markNoShow(bookingId);
      const b = data.booking;
      setBanner({
        type: "ok",
        text: `Đã đánh dấu vắng mặt buổi #${b.id} · Phí phạt: ${money(b.cancelFee)} · Hoàn: ${money(b.refundAmount)}`,
      });
      await Promise.all([refreshList(), refreshReport()]);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleReportSubmit(event) {
    event.preventDefault();
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(reportMonth || "")) {
      setBanner({ type: "err", text: "Vui lòng chọn tháng báo cáo hợp lệ (YYYY-MM)" });
      return;
    }
    await refreshReport(reportMonth);
  }

  return (
    <div>
      <h1>FitSlot</h1>
      <div className="meta">Quản lý đặt buổi tập với huấn luyện viên · Ngày hệ thống: {today}</div>

      {banner && <div className={`banner ${banner.type}`}>{banner.text}</div>}

      <div className="card">
        <h3>Đặt buổi tập</h3>
        <form className="form-grid" onSubmit={handleCreate}>
          <select value={form.trainerId} onChange={(e) => setForm({ ...form, trainerId: e.target.value })}>
            {trainers.map((trainer) => (
              <option key={trainer.id} value={trainer.id}>
                {trainer.name} - {CATEGORY_LABELS[trainer.category]} ({money(trainer.sessionPrice)}, {trainer.sessionMinutes} phút)
              </option>
            ))}
          </select>
          <input
            placeholder="Tên học viên"
            value={form.memberName}
            onChange={(e) => setForm({ ...form, memberName: e.target.value })}
          />
          <span />
          <label>
            Ngày tập <input type="date" value={form.sessionDate} onChange={(e) => setForm({ ...form, sessionDate: e.target.value })} />
          </label>
          <label>
            Giờ bắt đầu <input type="time" step="1800" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
          </label>
          <button type="submit">Đặt buổi</button>
        </form>
      </div>

      <div className="card">
        <div className="filter-row">
          <select value={filters.status} onChange={(e) => changeFilter("status", e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <select value={filters.category} onChange={(e) => changeFilter("category", e.target.value)}>
            <option value="">Tất cả loại lớp</option>
            {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Huấn luyện viên</th><th>Loại</th><th>Học viên</th><th>Ngày</th><th>Giờ</th><th>Giá buổi</th><th>Trạng thái</th><th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking.id}>
                <td>{booking.id}</td>
                <td>{booking.trainer?.name}</td>
                <td>{CATEGORY_LABELS[booking.trainer?.category]}</td>
                <td>{booking.memberName}</td>
                <td>{booking.sessionDate}</td>
                <td>{booking.startTime} - {booking.endTime}</td>
                <td>{money(booking.price)}</td>
                <td>{STATUS_LABELS[booking.status] || booking.status}</td>
                <td>
                  <div className="actions">
                    {booking.status === "BOOKED" && today !== "..." && booking.sessionDate < today ? (
                      <button
                        type="button"
                        className="warn"
                        title="Đánh dấu học viên vắng mặt (phạt 100%, hoàn 0)"
                        onClick={() => handleNoShow(booking.id)}
                      >
                        Vắng mặt
                      </button>
                    ) : (
                      <button
                        type="button"
                        title="Check-in học viên đến tập (chỉ đúng ngày tập)"
                        disabled={booking.status !== "BOOKED"}
                        onClick={() => handleCheckIn(booking.id)}
                      >
                        Check-in
                      </button>
                    )}
                    <button
                      type="button"
                      className="secondary"
                      title="Đổi ngày/giờ tập (trước ngày tập >= 1 ngày, tối đa 2 lần)"
                      disabled={booking.status !== "BOOKED"}
                      onClick={() => openReschedule(booking)}
                    >
                      Đổi lịch
                    </button>
                    <button
                      type="button"
                      className="danger"
                      title="Huỷ buổi tập (MEMBER hoặc GYM)"
                      disabled={booking.status !== "BOOKED"}
                      onClick={() => {
                        setRescheduleTarget(null);
                        setCancelTarget(booking);
                        setCancelBy("MEMBER");
                      }}
                    >
                      Huỷ
                    </button>
                    <button
                      type="button"
                      className="secondary"
                      title="Xem lịch sử đổi lịch của buổi tập"
                      onClick={() => handleViewHistory(booking.id)}
                    >
                      Lịch sử
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>

      {rescheduleTarget && (
        <div className="modal-backdrop" onClick={() => setRescheduleTarget(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3>Đổi lịch buổi #{rescheduleTarget.id} ({rescheduleTarget.memberName})</h3>
            <form className="form-grid" onSubmit={handleRescheduleSubmit}>
              <label>
                Ngày mới{" "}
                <input
                  type="date"
                  value={rescheduleForm.newDate}
                  onChange={(e) => setRescheduleForm({ ...rescheduleForm, newDate: e.target.value })}
                />
              </label>
              <label>
                Giờ mới{" "}
                <input
                  type="time"
                  step="1800"
                  value={rescheduleForm.newStartTime}
                  onChange={(e) => setRescheduleForm({ ...rescheduleForm, newStartTime: e.target.value })}
                />
              </label>
              <div>
                <button type="submit">Xác nhận đổi lịch</button>{" "}
                <button type="button" className="secondary" onClick={() => setRescheduleTarget(null)}>
                  Đóng
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {cancelTarget && (
        <div className="modal-backdrop" onClick={() => setCancelTarget(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3>Huỷ buổi #{cancelTarget.id} ({cancelTarget.memberName} · {cancelTarget.sessionDate})</h3>
            <form className="filter-row" onSubmit={handleCancelSubmit}>
              <select value={cancelBy} onChange={(e) => setCancelBy(e.target.value)}>
                <option value="MEMBER">Học viên huỷ (MEMBER)</option>
                <option value="GYM">Phòng tập huỷ (GYM)</option>
              </select>
              <button type="submit" className="danger">Xác nhận huỷ</button>
              <button type="button" className="secondary" onClick={() => setCancelTarget(null)}>
                Đóng
              </button>
            </form>
          </div>
        </div>
      )}

      {historyDetail && (
        <div className="modal-backdrop" onClick={() => setHistoryDetail(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3>
              Lịch sử đổi lịch buổi #{historyDetail.booking.id} (Đã đổi: {historyDetail.booking.rescheduleCount} lần · Tổng phí:{" "}
              {money(historyDetail.booking.rescheduleFee)})
            </h3>
            {historyDetail.history.length === 0 ? (
              <p>Chưa có lần đổi lịch nào được ghi nhận trong hệ thống cho buổi này.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Lần</th><th>Ngày giờ cũ</th><th>Ngày giờ mới</th><th>Phí đổi</th><th>Ngày thực hiện</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyDetail.history.map((item, idx) => (
                      <tr key={item.id}>
                        <td>{idx + 1}</td>
                        <td>{item.oldDate} {item.oldStartTime}</td>
                        <td>{item.newDate} {item.newStartTime}</td>
                        <td>{money(item.fee)}</td>
                        <td>{item.createdAt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div style={{ marginTop: 12 }}>
              <button type="button" className="secondary" onClick={() => setHistoryDetail(null)}>
                Đóng lịch sử
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <h3>Báo cáo theo tháng</h3>
        <form className="filter-row" onSubmit={handleReportSubmit}>
          <input
            type="month"
            value={reportMonth}
            onChange={(e) => setReportMonth(e.target.value)}
          />
          <button type="submit">Xem báo cáo</button>
        </form>
        {reportData && (
          <table>
            <thead>
              <tr>
                <th>Loại lớp</th>
                <th>Số buổi đã tập (CHECKED_IN)</th>
                <th>Số buổi bị huỷ (CANCELLED)</th>
                <th>Doanh thu</th>
              </tr>
            </thead>
            <tbody>
              {reportData.categories.map((row) => (
                <tr key={row.category}>
                  <td>{CATEGORY_LABELS[row.category] || row.category}</td>
                  <td>{row.checkedInCount}</td>
                  <td>{row.cancelledCount}</td>
                  <td>{money(row.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
