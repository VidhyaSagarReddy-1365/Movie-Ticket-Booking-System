package com.moviebooking.movie_ticket_booking.controller;

import com.moviebooking.movie_ticket_booking.dto.CreateUserRequest;
import com.moviebooking.movie_ticket_booking.dto.UserResponse;
import com.moviebooking.movie_ticket_booking.entity.User;
import com.moviebooking.movie_ticket_booking.enums.Role;
import com.moviebooking.movie_ticket_booking.repository.UserRepository;
import com.moviebooking.movie_ticket_booking.security.AuthTokenService;
import com.moviebooking.movie_ticket_booking.service.UserService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.Optional;

/**
 * Minimal register/login endpoints used by the React frontend.
 *
 * The returned token is signed by AuthTokenService and checked by AuthInterceptor
 * (401 without a valid token, 403 for non-admins on admin endpoints).
 * NOTE: passwords are still stored as plain text by UserService; switch to BCrypt
 * (and ideally Spring Security) before any real deployment.
 */
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserService userService;
    private final UserRepository userRepository;
    private final AuthTokenService tokenService;

    public record RegisterRequest(
            @NotBlank(message = "Name is required") String name,
            @NotBlank(message = "Email is required") @Email(message = "Email must be valid") String email,
            @NotBlank(message = "Password is required")
            @Size(min = 8, message = "Password must be at least 8 characters") String password) {
    }

    public record LoginRequest(
            @NotBlank(message = "Email is required") String email,
            @NotBlank(message = "Password is required") String password) {
    }

    public record AuthResponse(String token, String tokenType, Long userId, String name, String email, Role role) {
    }

    /** POST /api/auth/register: always creates a CUSTOMER. */
    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody RegisterRequest request) {
        CreateUserRequest create = new CreateUserRequest(request.name(), request.email(), request.password(), Role.CUSTOMER);
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.createUser(create));
    }

    /** POST /api/auth/login -> {token, tokenType, userId, name, email, role} */
    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        Optional<User> user = userRepository.findByEmail(request.email().trim().toLowerCase());
        if (user.isEmpty() || !user.get().getPassword().equals(request.password())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("status", 401, "message", "Invalid email or password"));
        }
        User u = user.get();
        String token = tokenService.issue(u.getId(), u.getRole());
        return ResponseEntity.ok(new AuthResponse(token, "Bearer", u.getId(), u.getName(), u.getEmail(), u.getRole()));
    }
}
