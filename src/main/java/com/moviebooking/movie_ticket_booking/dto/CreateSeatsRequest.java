package com.moviebooking.movie_ticket_booking.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateSeatsRequest {

    @Min(value = 1, message = "Rows must be at least 1")
    @Max(value = 26, message = "Rows must not exceed 26")
    private Integer rows;

    @Min(value = 1, message = "Seats per row must be at least 1")
    @Max(value = 50, message = "Seats per row must not exceed 50")
    private Integer seatsPerRow;

    private List<String> seatNumbers;
}
