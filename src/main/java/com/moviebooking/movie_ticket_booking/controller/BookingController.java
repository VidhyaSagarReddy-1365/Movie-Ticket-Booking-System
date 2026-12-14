package com.moviebooking.movie_ticket_booking.controller;

import com.moviebooking.movie_ticket_booking.dto.BookingRequest;
import com.moviebooking.movie_ticket_booking.dto.BookingResponse;
import com.moviebooking.movie_ticket_booking.dto.BulkBookingRequest;
import com.moviebooking.movie_ticket_booking.enums.BookingStatus;
import com.moviebooking.movie_ticket_booking.service.BookingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import com.moviebooking.movie_ticket_booking.security.AuthInterceptor;
import com.moviebooking.movie_ticket_booking.security.AuthTokenService.AuthUser;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.function.Supplier;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {

    /** The user verified by AuthInterceptor for this request. */
    private static AuthUser currentUser(HttpServletRequest http) {
        return (AuthUser) http.getAttribute(AuthInterceptor.AUTH_USER);
    }

    /** Customers may only act on their own bookings; admins on any. */
    private static void requireOwnerOrAdmin(HttpServletRequest http, Supplier<Long> ownerId) {
        AuthUser user = currentUser(http);
        if (user == null || (!user.isAdmin() && !user.userId().equals(ownerId.get()))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only access your own bookings.");
        }
    }


    private final BookingService bookingService;

    @PostMapping
    public ResponseEntity<BookingResponse> createBooking(@Valid @RequestBody BookingRequest request,
                                                        HttpServletRequest http) {
        requireOwnerOrAdmin(http, request::getUserId);
        return ResponseEntity.status(HttpStatus.CREATED).body(bookingService.createBooking(request));
    }

    @PostMapping("/bulk")
    public ResponseEntity<List<BookingResponse>> createBulkBooking(
            @Valid @RequestBody BulkBookingRequest request, HttpServletRequest http) {
        requireOwnerOrAdmin(http, request::getUserId);
        return ResponseEntity.status(HttpStatus.CREATED).body(bookingService.createBulkBooking(request));
    }

    @PatchMapping("/{id}/cancel")
    public ResponseEntity<BookingResponse> cancelBooking(@PathVariable Long id, HttpServletRequest http) {
        requireOwnerOrAdmin(http, () -> bookingService.getBookingById(id).getUserId());
        return ResponseEntity.ok(bookingService.cancelBooking(id));
    }

    /** GET /api/bookings: every booking, admin only (enforced by AuthInterceptor). */
    @GetMapping
    public ResponseEntity<List<BookingResponse>> getAllBookings(@RequestParam(required = false) BookingStatus status) {
        return ResponseEntity.ok(bookingService.getAllBookings(status));
    }

    @GetMapping("/{id}")
    public ResponseEntity<BookingResponse> getBookingById(@PathVariable Long id, HttpServletRequest http) {
        BookingResponse booking = bookingService.getBookingById(id);
        requireOwnerOrAdmin(http, booking::getUserId);
        return ResponseEntity.ok(booking);
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<BookingResponse>> getBookingsByUser(
            @PathVariable Long userId,
            @RequestParam(required = false) BookingStatus status,
            HttpServletRequest http) {
        requireOwnerOrAdmin(http, () -> userId);
        return ResponseEntity.ok(bookingService.getBookingsByUser(userId, status));
    }
}
