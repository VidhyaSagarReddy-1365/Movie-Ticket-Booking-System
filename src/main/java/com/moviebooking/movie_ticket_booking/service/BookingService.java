package com.moviebooking.movie_ticket_booking.service;

import com.moviebooking.movie_ticket_booking.dto.BookingRequest;
import com.moviebooking.movie_ticket_booking.dto.BookingResponse;
import com.moviebooking.movie_ticket_booking.dto.BulkBookingRequest;
import com.moviebooking.movie_ticket_booking.entity.Booking;
import com.moviebooking.movie_ticket_booking.entity.Seat;
import com.moviebooking.movie_ticket_booking.entity.Show;
import com.moviebooking.movie_ticket_booking.entity.User;
import com.moviebooking.movie_ticket_booking.enums.BookingStatus;
import com.moviebooking.movie_ticket_booking.exception.BadRequestException;
import com.moviebooking.movie_ticket_booking.exception.ConflictException;
import com.moviebooking.movie_ticket_booking.exception.ForbiddenException;
import com.moviebooking.movie_ticket_booking.exception.ResourceNotFoundException;
import com.moviebooking.movie_ticket_booking.repository.BookingRepository;
import com.moviebooking.movie_ticket_booking.repository.SeatRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class BookingService {

    private final BookingRepository bookingRepository;
    private final SeatRepository seatRepository;
    private final UserService userService;

    @Transactional
    public BookingResponse createBooking(BookingRequest request) {
        if (request.getUserId() == null) {
            throw new BadRequestException("User id is required");
        }
        User user = userService.findUserOrThrow(request.getUserId());
        Seat seat = lockAndValidateSeat(request.getSeatId());

        seat.setAvailable(false);
        seatRepository.save(seat);

        Booking booking = buildConfirmedBooking(user, seat);
        return toResponse(bookingRepository.save(booking));
    }

    @Transactional
    public List<BookingResponse> createBulkBooking(BulkBookingRequest request) {
        if (request.getUserId() == null) {
            throw new BadRequestException("User id is required");
        }
        User user = userService.findUserOrThrow(request.getUserId());

        Set<Long> uniqueIds = new HashSet<>(request.getSeatIds());
        if (uniqueIds.size() != request.getSeatIds().size()) {
            throw new BadRequestException("Duplicate seat ids in booking request");
        }

        // Lock seats in ascending id order to avoid deadlocks under concurrency.
        List<Long> sortedIds = uniqueIds.stream().sorted().toList();
        List<Seat> lockedSeats = new ArrayList<>(sortedIds.size());
        Long showId = null;

        for (Long seatId : sortedIds) {
            Seat seat = lockAndValidateSeat(seatId);
            Long currentShowId = seat.getShow().getId();
            if (showId == null) {
                showId = currentShowId;
            } else if (!showId.equals(currentShowId)) {
                throw new BadRequestException("All seats in a bulk booking must belong to the same show");
            }
            lockedSeats.add(seat);
        }

        List<Booking> bookings = new ArrayList<>(lockedSeats.size());
        for (Seat seat : lockedSeats) {
            seat.setAvailable(false);
            bookings.add(buildConfirmedBooking(user, seat));
        }

        seatRepository.saveAll(lockedSeats);
        return bookingRepository.saveAll(bookings).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public BookingResponse cancelBooking(Long bookingId) {
        return cancelBooking(bookingId, null, true);
    }

    @Transactional
    public BookingResponse cancelBooking(Long bookingId, Long requesterId, boolean isAdmin) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking", bookingId));

        if (!isAdmin && requesterId != null && !booking.getUser().getId().equals(requesterId)) {
            throw new ForbiddenException("You can only cancel your own bookings");
        }

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new BadRequestException("Booking is already cancelled");
        }

        Seat seat = seatRepository.findByIdForUpdate(booking.getSeat().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Seat", booking.getSeat().getId()));

        booking.setStatus(BookingStatus.CANCELLED);
        seat.setAvailable(true);

        seatRepository.save(seat);
        return toResponse(bookingRepository.save(booking));
    }

    @Transactional(readOnly = true)
    public BookingResponse getBookingById(Long id) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking", id));
        return toResponse(booking);
    }

    @Transactional(readOnly = true)
    public BookingResponse getBookingById(Long id, Long requesterId, boolean isAdmin) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking", id));
        if (!isAdmin && requesterId != null && !booking.getUser().getId().equals(requesterId)) {
            throw new ForbiddenException("You can only view your own bookings");
        }
        return toResponse(booking);
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getAllBookings() {
        return bookingRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getBookingsByUser(Long userId, BookingStatus status) {
        userService.findUserOrThrow(userId);
        List<Booking> bookings = (status != null)
                ? bookingRepository.findByUserIdAndStatus(userId, status)
                : bookingRepository.findByUserId(userId);
        return bookings.stream()
                .map(this::toResponse)
                .toList();
    }

    private Seat lockAndValidateSeat(Long seatId) {
        Seat seat = seatRepository.findByIdForUpdate(seatId)
                .orElseThrow(() -> new ResourceNotFoundException("Seat", seatId));

        if (!seat.isAvailable() || bookingRepository.existsBySeatIdAndStatus(seatId, BookingStatus.CONFIRMED)) {
            throw new ConflictException("Seat " + seat.getSeatNumber() + " is already booked");
        }
        return seat;
    }

    private Booking buildConfirmedBooking(User user, Seat seat) {
        Booking booking = new Booking();
        booking.setUser(user);
        booking.setSeat(seat);
        booking.setBookingDate(LocalDateTime.now());
        booking.setStatus(BookingStatus.CONFIRMED);
        return booking;
    }

    private BookingResponse toResponse(Booking booking) {
        Seat seat = booking.getSeat();
        Show show = seat.getShow();

        return BookingResponse.builder()
                .id(booking.getId())
                .userId(booking.getUser().getId())
                .userName(booking.getUser().getName())
                .userEmail(booking.getUser().getEmail())
                .seatId(seat.getId())
                .seatNumber(seat.getSeatNumber())
                .showId(show.getId())
                .movieTitle(show.getMovie().getTitle())
                .theatreName(show.getTheatre().getName())
                .theatreLocation(show.getTheatre().getLocation())
                .showDate(show.getShowDate())
                .showTime(show.getShowTime())
                .bookingDate(booking.getBookingDate())
                .status(booking.getStatus())
                .build();
    }
}
