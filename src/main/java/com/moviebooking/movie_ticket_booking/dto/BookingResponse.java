package com.moviebooking.movie_ticket_booking.dto;

import com.moviebooking.movie_ticket_booking.enums.BookingStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BookingResponse {

    private Long id;
    private Long userId;
    private String userName;
    private String userEmail;
    private Long seatId;
    private String seatNumber;
    private Long showId;
    private String movieTitle;
    private String theatreName;
    private String theatreLocation;
    private LocalDate showDate;
    private LocalTime showTime;
    private LocalDateTime bookingDate;
    private BookingStatus status;
}
