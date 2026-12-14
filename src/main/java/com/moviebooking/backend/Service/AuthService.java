package com.moviebooking.backend.service;

import com.moviebooking.backend.dto.RegisterRequest;
import com.moviebooking.backend.dto.AuthResponse;
import com.moviebooking.backend.entity.User;
import com.moviebooking.backend.enums.Role;
import com.moviebooking.backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

@Service
public class AuthService {

    private final UserRepository userRepository;

    private final PasswordEncoder passwordEncoder;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public AuthResponse register(RegisterRequest request) {

        // Normalize email
        String email = request.email()
                .trim()
                .toLowerCase(Locale.ROOT);

        // Check duplicate email
        if (userRepository.existsByEmail(email)) {

            throw new IllegalStateException(
                "Email already registered"
            );
        }

        // Validate name
        if (request.name().trim().length() < 2) {

            throw new IllegalArgumentException(
                "Name must contain at least 2 characters"
            );
        }

        // BCrypt password byte limit
        if (request.password()
                .getBytes(StandardCharsets.UTF_8).length > 72) {

            throw new IllegalArgumentException(
                "Password must not exceed 72 bytes"
            );
        }

        // Create user object
        User user = new User();

        user.setName(request.name().trim());

        user.setEmail(email);

        // Hash password
        user.setPassword(
            passwordEncoder.encode(request.password())
        );

        // Assign default role
        user.setRole(Role.CUSTOMER);

        // Save user in database
        User savedUser = userRepository.save(user);

        // Return response
        return new AuthResponse(
            savedUser.getId(),
            savedUser.getName(),
            savedUser.getEmail(),
            savedUser.getRole()
        );
    }
}