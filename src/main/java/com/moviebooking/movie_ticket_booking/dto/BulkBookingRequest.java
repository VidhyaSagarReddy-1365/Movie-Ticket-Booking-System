package com.moviebooking.movie_ticket_booking.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BulkBookingRequest {

    @NotNull(message = "User id is required")
    private Long userId;

    @NotEmpty(message = "At least one seat id is required")
    private List<@NotNull(message = "Seat id must not be null") Long> seatIds;
}
