package com.moviebooking.movie_ticket_booking.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MovieResponse {

    private Long id;
    private String title;
    private String genre;
    private String language;
    private Integer duration;
    private Integer durationMinutes;
    private String description;
    private String posterUrl;
}
