package com.moviebooking.movie_ticket_booking.controller;

import com.moviebooking.movie_ticket_booking.dto.BookingRequest;
import com.moviebooking.movie_ticket_booking.dto.BookingResponse;
import com.moviebooking.movie_ticket_booking.dto.BulkBookingRequest;
import com.moviebooking.movie_ticket_booking.enums.BookingStatus;
import com.moviebooking.movie_ticket_booking.exception.BadRequestException;
import com.moviebooking.movie_ticket_booking.exception.ForbiddenException;
import com.moviebooking.movie_ticket_booking.security.JwtService;
import com.moviebooking.movie_ticket_booking.service.BookingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    @PostMapping
    public ResponseEntity<BookingResponse> createBooking(
            @Valid @RequestBody BookingRequest request,
            Authentication authentication) {
        Long authUserId = JwtService.extractUserId(authentication);
        if (request.getUserId() == null) {
            request.setUserId(authUserId);
        } else if (authUserId != null && !JwtService.isAdmin(authentication)
                && !authUserId.equals(request.getUserId())) {
            throw new ForbiddenException("You can only create bookings for your own account");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(bookingService.createBooking(request));
    }

    @PostMapping("/bulk")
    public ResponseEntity<List<BookingResponse>> createBulkBooking(
            @Valid @RequestBody BulkBookingRequest request,
            Authentication authentication) {
        Long authUserId = JwtService.extractUserId(authentication);
        if (request.getUserId() == null) {
            request.setUserId(authUserId);
        } else if (authUserId != null && !JwtService.isAdmin(authentication)
                && !authUserId.equals(request.getUserId())) {
            throw new ForbiddenException("You can only create bookings for your own account");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(bookingService.createBulkBooking(request));
    }

    @RequestMapping(value = "/{id}/cancel", method = {RequestMethod.PATCH, RequestMethod.PUT})
    public ResponseEntity<BookingResponse> cancelBooking(
            @PathVariable Long id,
            Authentication authentication) {
        Long authUserId = JwtService.extractUserId(authentication);
        boolean isAdmin = JwtService.isAdmin(authentication);
        return ResponseEntity.ok(bookingService.cancelBooking(id, authUserId, isAdmin));
    }

    @GetMapping
    public ResponseEntity<List<BookingResponse>> getAllBookings() {
        return ResponseEntity.ok(bookingService.getAllBookings());
    }

    @GetMapping("/my")
    public ResponseEntity<List<BookingResponse>> getMyBookings(
            @RequestParam(required = false) BookingStatus status,
            Authentication authentication) {
        Long authUserId = JwtService.extractUserId(authentication);
        if (authUserId == null) {
            throw new BadRequestException("Authenticated user id not found in token");
        }
        return ResponseEntity.ok(bookingService.getBookingsByUser(authUserId, status));
    }

    @GetMapping("/{id}")
    public ResponseEntity<BookingResponse> getBookingById(
            @PathVariable Long id,
            Authentication authentication) {
        Long authUserId = JwtService.extractUserId(authentication);
        boolean isAdmin = JwtService.isAdmin(authentication);
        return ResponseEntity.ok(bookingService.getBookingById(id, authUserId, isAdmin));
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<BookingResponse>> getBookingsByUser(
            @PathVariable Long userId,
            @RequestParam(required = false) BookingStatus status,
            Authentication authentication) {
        Long authUserId = JwtService.extractUserId(authentication);
        if (authUserId != null && !JwtService.isAdmin(authentication) && !authUserId.equals(userId)) {
            throw new ForbiddenException("You can only view your own bookings");
        }
        return ResponseEntity.ok(bookingService.getBookingsByUser(userId, status));
    }
}
