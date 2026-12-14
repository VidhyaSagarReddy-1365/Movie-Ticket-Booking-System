package com.moviebooking.movie_ticket_booking.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class ShowRequest {

    @NotNull(message = "Movie id is required")
    private Long movieId;

    @NotNull(message = "Theatre id is required")
    private Long theatreId;

    @NotNull(message = "Show date is required")
    private LocalDate showDate;

    @NotNull(message = "Show time is required")
    private LocalTime showTime;

    @Min(value = 1, message = "Rows must be at least 1")
    @Max(value = 26, message = "Rows must not exceed 26")
    private Integer rows;

    @Min(value = 1, message = "Seats per row must be at least 1")
    @Max(value = 50, message = "Seats per row must not exceed 50")
    private Integer seatsPerRow;

    private List<String> seatNumbers;
}
