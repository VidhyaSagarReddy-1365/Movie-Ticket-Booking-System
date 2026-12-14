package com.moviebooking.movie_ticket_booking.dto;

import com.moviebooking.movie_ticket_booking.enums.Role;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuthResponse {

    private String token;
    private String tokenType;
    private Long id;
    private Long userId;
    private String name;
    private String email;
    private Role role;
}
