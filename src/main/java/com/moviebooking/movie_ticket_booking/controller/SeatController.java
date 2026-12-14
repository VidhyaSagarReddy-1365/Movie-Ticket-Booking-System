package com.moviebooking.movie_ticket_booking.controller;

import com.moviebooking.movie_ticket_booking.dto.CreateSeatsRequest;
import com.moviebooking.movie_ticket_booking.dto.SeatResponse;
import com.moviebooking.movie_ticket_booking.service.SeatService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class SeatController {

    private final SeatService seatService;

    @PostMapping("/api/shows/{showId}/seats")
    public ResponseEntity<List<SeatResponse>> addSeatsToShow(
            @PathVariable Long showId,
            @Valid @RequestBody CreateSeatsRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(seatService.addSeatsToShow(showId, request));
    }

    @GetMapping({"/api/shows/{showId}/seats", "/api/seats/show/{showId}"})
    public ResponseEntity<List<SeatResponse>> getSeatsByShow(
            @PathVariable Long showId,
            @RequestParam(defaultValue = "false") boolean availableOnly) {
        return ResponseEntity.ok(seatService.getSeatsByShow(showId, availableOnly));
    }
}
