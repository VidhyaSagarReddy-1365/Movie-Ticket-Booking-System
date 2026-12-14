package com.moviebooking.movie_ticket_booking.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class BulkBookingRequest {

    private Long userId;

    @NotEmpty(message = "At least one seat id is required")
    private List<@NotNull(message = "Seat id must not be null") Long> seatIds;
}
