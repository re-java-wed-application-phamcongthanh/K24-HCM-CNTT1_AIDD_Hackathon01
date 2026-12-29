package com.fitslot.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.fitslot.dto.MonthlyReportRow;
import com.fitslot.exception.ApiException;
import com.fitslot.model.*;
import com.fitslot.repository.BookingRepository;
import com.fitslot.repository.RescheduleLogRepository;
import com.fitslot.repository.TrainerRepository;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

  @Mock
  private BookingRepository bookingRepository;
  @Mock
  private TrainerRepository trainerRepository;
  @Mock
  private RescheduleLogRepository rescheduleLogRepository;

  private BookingService service;

  @BeforeEach
  void setUp() {
    service = new BookingService(bookingRepository, trainerRepository, rescheduleLogRepository, "2026-12-22");
  }

  private Trainer trainer(Long id, ClassCategory cat, int price, int minutes) {
    Trainer t = new Trainer();
    t.setId(id);
    t.setName("Trainer " + id);
    t.setCategory(cat);
    t.setSessionPrice(price);
    t.setSessionMinutes(minutes);
    return t;
  }

  private Booking booking(Long id, Trainer t, String date, String time, int price, BookingStatus status) {
    Booking b = new Booking();
    b.setId(id);
    b.setTrainer(t);
    b.setMemberName("Member " + id);
    b.setSessionDate(LocalDate.parse(date));
    b.setStartTime(LocalTime.parse(time));
    b.setPrice(price);
    b.setStatus(status);
    return b;
  }

  @Test
  void listBookings_filtersByStatusAndCategory_invalidCategoryReturns400() {
    Trainer yoga = trainer(1L, ClassCategory.YOGA, 185000, 60);
    Trainer boxing = trainer(3L, ClassCategory.BOXING, 250000, 60);
    Booking b1 = booking(1L, yoga, "2026-12-22", "07:00", 185000, BookingStatus.BOOKED);
    Booking b2 = booking(2L, boxing, "2026-12-24", "18:00", 250000, BookingStatus.BOOKED);
    when(bookingRepository.findAllByOrderBySessionDateAscStartTimeAscIdAsc()).thenReturn(List.of(b1, b2));

    List<Booking> result = service.listBookings("BOOKED", "YOGA");
    assertEquals(1, result.size());
    assertEquals(1L, result.get(0).getId());

    ApiException ex = assertThrows(ApiException.class, () -> service.listBookings(null, "PILATES"));
    assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
  }

  @Test
  void checkIn_validatesExistsStatusAndToday() {
    Trainer yoga = trainer(1L, ClassCategory.YOGA, 185000, 60);
    Booking todayBooked = booking(1L, yoga, "2026-12-22", "07:00", 185000, BookingStatus.BOOKED);
    Booking futureBooked = booking(2L, yoga, "2026-12-24", "07:00", 185000, BookingStatus.BOOKED);
    Booking cancelled = booking(6L, yoga, "2026-12-22", "09:00", 185000, BookingStatus.CANCELLED);

    when(bookingRepository.findById(999L)).thenReturn(Optional.empty());
    ApiException notFound = assertThrows(ApiException.class, () -> service.checkInBooking(999L));
    assertEquals(HttpStatus.NOT_FOUND, notFound.getStatus());

    when(bookingRepository.findById(6L)).thenReturn(Optional.of(cancelled));
    ApiException wrongStatus = assertThrows(ApiException.class, () -> service.checkInBooking(6L));
    assertEquals(HttpStatus.CONFLICT, wrongStatus.getStatus());

    when(bookingRepository.findById(2L)).thenReturn(Optional.of(futureBooked));
    ApiException wrongDate = assertThrows(ApiException.class, () -> service.checkInBooking(2L));
    assertEquals(HttpStatus.CONFLICT, wrongDate.getStatus());

    when(bookingRepository.findById(1L)).thenReturn(Optional.of(todayBooked));
    when(bookingRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
    Booking checked = service.checkInBooking(1L);
    assertEquals(BookingStatus.CHECKED_IN, checked.getStatus());
  }

  @Test
  void reschedule_feeTiersAndRoundingAndBoundaries() {
    Trainer yoga = trainer(1L, ClassCategory.YOGA, 185000, 60);
    Booking b = booking(8L, yoga, "2026-12-25", "19:00", 185000, BookingStatus.BOOKED);

    when(bookingRepository.findById(8L)).thenReturn(Optional.of(b));
    when(bookingRepository.findByTrainerIdAndSessionDateAndStatusIn(eq(1L), any(), anyList())).thenReturn(List.of());
    when(bookingRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
    when(rescheduleLogRepository.findByBookingIdOrderByIdAsc(8L)).thenReturn(List.of());

    // < 12:00 -> 10% of 185000 = 18500 -> rounded 19000
    Map<String, Object> res1 = service.rescheduleBooking(8L, "2026-12-26", "07:00");
    assertEquals(19000, res1.get("fee"));

    // 12:00 -> 20% of 185000 = 37000
    Map<String, Object> res2 = service.rescheduleBooking(8L, "2026-12-26", "12:00");
    assertEquals(37000, res2.get("fee"));

    // 3rd reschedule -> 409
    ApiException limit = assertThrows(ApiException.class, () -> service.rescheduleBooking(8L, "2026-12-26", "17:00"));
    assertEquals(HttpStatus.CONFLICT, limit.getStatus());
  }

  @Test
  void reschedule_1630Is20Percent_1700Is30Percent_andBackToBackAllowed() {
    Trainer boxing90 = trainer(4L, ClassCategory.BOXING, 220000, 90);
    Booking existing = booking(4L, boxing90, "2026-12-23", "09:00", 220000, BookingStatus.BOOKED);
    Booking target = booking(5L, boxing90, "2026-12-26", "17:00", 220000, BookingStatus.BOOKED);

    when(bookingRepository.findById(5L)).thenReturn(Optional.of(target));
    when(bookingRepository.findByTrainerIdAndSessionDateAndStatusIn(eq(4L), eq(LocalDate.parse("2026-12-23")), anyList()))
        .thenReturn(List.of(existing));
    when(bookingRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
    when(rescheduleLogRepository.findByBookingIdOrderByIdAsc(5L)).thenReturn(List.of());

    // 10:00 overlaps 09:00-10:30 -> 409
    ApiException overlap = assertThrows(ApiException.class, () -> service.rescheduleBooking(5L, "2026-12-23", "10:00"));
    assertEquals(HttpStatus.CONFLICT, overlap.getStatus());

    // 10:30 starts right when 09:00-10:30 ends -> allowed
    Map<String, Object> backToBack = service.rescheduleBooking(5L, "2026-12-23", "10:30");
    assertEquals(22000, backToBack.get("fee"));

    // 16:30 is < 17:00 -> 20% = 44000
    Map<String, Object> res1630 = service.rescheduleBooking(5L, "2026-12-24", "16:30");
    assertEquals(44000, res1630.get("fee"));
  }

  @Test
  void cancel_memberAndGymAndNoShow_andMonthlyReport() {
    Trainer boxing90 = trainer(4L, ClassCategory.BOXING, 220000, 90);
    Trainer yoga90 = trainer(2L, ClassCategory.YOGA, 150000, 90);
    Trainer boxing60 = trainer(3L, ClassCategory.BOXING, 250000, 60);

    // #4: 2026-12-23 (1 day notice) -> MEMBER penalty 30% = 66000, refund = 154000
    Booking b4 = booking(4L, boxing90, "2026-12-23", "09:00", 220000, BookingStatus.BOOKED);
    when(bookingRepository.findById(4L)).thenReturn(Optional.of(b4));
    when(bookingRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
    Booking cancelled4 = service.cancelBooking(4L, "MEMBER");
    assertEquals(66000, cancelled4.getCancelFee());
    assertEquals(154000, cancelled4.getRefundAmount());

    // #9: GYM cancel with rescheduleFee 45000 -> cancelFee = 0, refund = 195000
    Booking b9 = booking(9L, yoga90, "2026-12-27", "08:00", 150000, BookingStatus.BOOKED);
    b9.setRescheduleCount(2);
    b9.setRescheduleFee(45000);
    when(bookingRepository.findById(9L)).thenReturn(Optional.of(b9));
    Booking cancelled9 = service.cancelBooking(9L, "GYM");
    assertEquals(0, cancelled9.getCancelFee());
    assertEquals(195000, cancelled9.getRefundAmount());

    // #14: No-show (2026-12-19 < 2026-12-22) -> CANCELLED, MEMBER, cancelFee = 250000, refund = 0
    Booking b14 = booking(14L, boxing60, "2026-12-19", "19:00", 250000, BookingStatus.BOOKED);
    when(bookingRepository.findById(14L)).thenReturn(Optional.of(b14));
    Booking noShow14 = service.markNoShow(14L);
    assertEquals(BookingStatus.CANCELLED, noShow14.getStatus());
    assertEquals(CancelledBy.MEMBER, noShow14.getCancelledBy());
    assertEquals(250000, noShow14.getCancelFee());
    assertEquals(0, noShow14.getRefundAmount());

    // Monthly report invalid param -> 400
    ApiException badMonth = assertThrows(ApiException.class, () -> service.getMonthlyReport("2026-13"));
    assertEquals(HttpStatus.BAD_REQUEST, badMonth.getStatus());

    // Monthly report 2026-11
    Trainer fitness = trainer(5L, ClassCategory.FITNESS, 300000, 60);
    Booking nov1 = booking(16L, boxing90, "2026-11-28", "09:00", 220000, BookingStatus.CHECKED_IN);
    Booking nov2 = booking(17L, fitness, "2026-11-20", "18:00", 300000, BookingStatus.CANCELLED);
    nov2.setCancelFee(150000);
    nov2.setRefundAmount(150000);
    Booking nov3 = booking(18L, yoga90, "2026-11-12", "08:00", 150000, BookingStatus.CHECKED_IN);
    when(bookingRepository.findBySessionDateBetween(LocalDate.of(2026, 11, 1), LocalDate.of(2026, 11, 30)))
        .thenReturn(List.of(nov1, nov2, nov3));

    @SuppressWarnings("unchecked")
    List<MonthlyReportRow> rows = (List<MonthlyReportRow>) service.getMonthlyReport("2026-11").get("categories");
    assertEquals(3, rows.size());
    assertEquals(150000L, rows.get(0).getRevenue()); // YOGA
    assertEquals(220000L, rows.get(1).getRevenue()); // BOXING
    assertEquals(150000L, rows.get(2).getRevenue()); // FITNESS
  }
}

