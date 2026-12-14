package com.moviebooking.movie_ticket_booking.service;

import com.moviebooking.movie_ticket_booking.dto.BookingRequest;
import com.moviebooking.movie_ticket_booking.dto.BookingResponse;
import com.moviebooking.movie_ticket_booking.dto.BulkBookingRequest;
import com.moviebooking.movie_ticket_booking.entity.*;
import com.moviebooking.movie_ticket_booking.enums.BookingStatus;
import com.moviebooking.movie_ticket_booking.enums.Role;
import com.moviebooking.movie_ticket_booking.exception.BadRequestException;
import com.moviebooking.movie_ticket_booking.exception.ConflictException;
import com.moviebooking.movie_ticket_booking.repository.BookingRepository;
import com.moviebooking.movie_ticket_booking.repository.SeatRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private SeatRepository seatRepository;
    @Mock
    private UserService userService;

    @InjectMocks
    private BookingService bookingService;

    private User user;
    private Show show;
    private Seat seat1;
    private Seat seat2;

    @BeforeEach
    void setUp() {
        user = new User(1L, "Alice", "alice@example.com", "secret", Role.CUSTOMER, null);
        Movie movie = new Movie(10L, "Inception", "Sci-Fi", "English", 148, "Dreams", null);
        Theatre theatre = new Theatre(20L, "PVR IMAX", "Downtown");
        show = new Show(30L, movie, theatre, LocalDate.of(2026, 12, 20), LocalTime.of(19, 30));
        seat1 = new Seat(100L, show, "A1", true);
        seat2 = new Seat(101L, show, "A2", true);
    }

    @Test
    void createBooking_success() {
        when(userService.findUserOrThrow(1L)).thenReturn(user);
        when(seatRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(seat1));
        when(bookingRepository.existsBySeatIdAndStatus(100L, BookingStatus.CONFIRMED)).thenReturn(false);
        when(seatRepository.save(seat1)).thenReturn(seat1);
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> {
            Booking b = inv.getArgument(0);
            b.setId(500L);
            return b;
        });

        BookingResponse response = bookingService.createBooking(new BookingRequest(1L, 100L));

        assertEquals(500L, response.getId());
        assertEquals(1L, response.getUserId());
        assertEquals("A1", response.getSeatNumber());
        assertEquals(BookingStatus.CONFIRMED, response.getStatus());
        assertFalse(seat1.isAvailable());
    }

    @Test
    void createBooking_seatUnavailable_throwsConflict() {
        seat1.setAvailable(false);
        when(userService.findUserOrThrow(1L)).thenReturn(user);
        when(seatRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(seat1));

        assertThrows(ConflictException.class,
                () -> bookingService.createBooking(new BookingRequest(1L, 100L)));
        verify(bookingRepository, never()).save(any());
    }

    @Test
    void createBulkBooking_locksInSortedOrderAndSucceeds() {
        when(userService.findUserOrThrow(1L)).thenReturn(user);
        when(seatRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(seat1));
        when(seatRepository.findByIdForUpdate(101L)).thenReturn(Optional.of(seat2));
        when(bookingRepository.existsBySeatIdAndStatus(anyLong(), eq(BookingStatus.CONFIRMED))).thenReturn(false);
        when(bookingRepository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));

        List<BookingResponse> responses = bookingService.createBulkBooking(
                new BulkBookingRequest(1L, List.of(101L, 100L)));

        assertEquals(2, responses.size());
        assertFalse(seat1.isAvailable());
        assertFalse(seat2.isAvailable());

        InOrder inOrder = inOrder(seatRepository);
        inOrder.verify(seatRepository).findByIdForUpdate(100L);
        inOrder.verify(seatRepository).findByIdForUpdate(101L);
    }

    @Test
    void createBulkBooking_duplicateSeatIds_throwsBadRequest() {
        when(userService.findUserOrThrow(1L)).thenReturn(user);

        assertThrows(BadRequestException.class,
                () -> bookingService.createBulkBooking(new BulkBookingRequest(1L, List.of(100L, 100L))));
    }

    @Test
    void createBulkBooking_differentShows_throwsBadRequest() {
        Show otherShow = new Show(31L, show.getMovie(), show.getTheatre(),
                LocalDate.of(2026, 12, 21), LocalTime.of(20, 0));
        Seat otherSeat = new Seat(102L, otherShow, "B1", true);

        when(userService.findUserOrThrow(1L)).thenReturn(user);
        when(seatRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(seat1));
        when(seatRepository.findByIdForUpdate(102L)).thenReturn(Optional.of(otherSeat));
        when(bookingRepository.existsBySeatIdAndStatus(anyLong(), eq(BookingStatus.CONFIRMED))).thenReturn(false);

        assertThrows(BadRequestException.class,
                () -> bookingService.createBulkBooking(new BulkBookingRequest(1L, List.of(100L, 102L))));
    }

    @Test
    void cancelBooking_success_freesSeat() {
        seat1.setAvailable(false);
        Booking booking = new Booking(500L, user, seat1, LocalDateTime.now(), BookingStatus.CONFIRMED);

        when(bookingRepository.findById(500L)).thenReturn(Optional.of(booking));
        when(seatRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(seat1));
        when(seatRepository.save(seat1)).thenReturn(seat1);
        when(bookingRepository.save(booking)).thenReturn(booking);

        BookingResponse response = bookingService.cancelBooking(500L);

        assertEquals(BookingStatus.CANCELLED, response.getStatus());
        assertTrue(seat1.isAvailable());
    }

    @Test
    void cancelBooking_alreadyCancelled_throwsBadRequest() {
        Booking booking = new Booking(500L, user, seat1, LocalDateTime.now(), BookingStatus.CANCELLED);
        when(bookingRepository.findById(500L)).thenReturn(Optional.of(booking));

        assertThrows(BadRequestException.class, () -> bookingService.cancelBooking(500L));
    }

    @Test
    void getBookingsByUser_withStatusFilter() {
        Booking booking = new Booking(500L, user, seat1, LocalDateTime.now(), BookingStatus.CONFIRMED);
        when(userService.findUserOrThrow(1L)).thenReturn(user);
        when(bookingRepository.findByUserIdAndStatus(1L, BookingStatus.CONFIRMED)).thenReturn(List.of(booking));

        List<BookingResponse> result = bookingService.getBookingsByUser(1L, BookingStatus.CONFIRMED);

        assertEquals(1, result.size());
        assertEquals(BookingStatus.CONFIRMED, result.get(0).getStatus());
    }
}
