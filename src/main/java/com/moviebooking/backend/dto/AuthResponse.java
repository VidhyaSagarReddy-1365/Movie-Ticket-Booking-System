package com.moviebooking.backend.dto;

import com.moviebooking.backend.enums.Role;

public record AuthResponse(

    Long id,
    String name,
    String email,
    Role role

) {}