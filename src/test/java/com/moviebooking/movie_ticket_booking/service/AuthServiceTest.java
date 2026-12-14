package com.moviebooking.movie_ticket_booking.service;

import com.moviebooking.movie_ticket_booking.dto.AuthResponse;
import com.moviebooking.movie_ticket_booking.dto.LoginRequest;
import com.moviebooking.movie_ticket_booking.dto.RegisterRequest;
import com.moviebooking.movie_ticket_booking.entity.User;
import com.moviebooking.movie_ticket_booking.enums.Role;
import com.moviebooking.movie_ticket_booking.exception.ConflictException;
import com.moviebooking.movie_ticket_booking.exception.UnauthorizedException;
import com.moviebooking.movie_ticket_booking.repository.UserRepository;
import com.moviebooking.movie_ticket_booking.security.JwtService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private JwtService jwtService;

    @InjectMocks
    private AuthService authService;

    @Test
    void register_success_hashesPasswordAndReturnsJwt() {
        RegisterRequest request = new RegisterRequest("Alice", "Alice@Example.com", "Password123!");
        when(userRepository.existsByEmail("alice@example.com")).thenReturn(false);
        when(passwordEncoder.encode("Password123!")).thenReturn("$2a$12$hashed");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(1L);
            return u;
        });
        when(jwtService.generateToken(any(User.class))).thenReturn("jwt-token-value");

        AuthResponse response = authService.register(request);

        assertEquals("jwt-token-value", response.getToken());
        assertEquals("Bearer", response.getTokenType());
        assertEquals(1L, response.getUserId());
        assertEquals("alice@example.com", response.getEmail());
        assertEquals(Role.CUSTOMER, response.getRole());
        verify(passwordEncoder).encode("Password123!");
    }

    @Test
    void register_duplicateEmail_throwsConflict() {
        when(userRepository.existsByEmail("alice@example.com")).thenReturn(true);

        assertThrows(ConflictException.class,
                () -> authService.register(new RegisterRequest("Alice", "alice@example.com", "Password123!")));
        verify(userRepository, never()).save(any());
    }

    @Test
    void login_validCredentials_returnsToken() {
        User user = new User(1L, "Alice", "alice@example.com", "$2a$12$hashed", Role.CUSTOMER, null);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("Password123!", "$2a$12$hashed")).thenReturn(true);
        when(jwtService.generateToken(user)).thenReturn("jwt-token-value");

        AuthResponse response = authService.login(new LoginRequest("Alice@Example.com", "Password123!"));

        assertEquals("jwt-token-value", response.getToken());
        assertEquals(1L, response.getUserId());
        assertEquals(Role.CUSTOMER, response.getRole());
    }

    @Test
    void login_invalidPassword_throwsUnauthorized() {
        User user = new User(1L, "Alice", "alice@example.com", "$2a$12$hashed", Role.CUSTOMER, null);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong", "$2a$12$hashed")).thenReturn(false);

        assertThrows(UnauthorizedException.class,
                () -> authService.login(new LoginRequest("alice@example.com", "wrong")));
    }
}
