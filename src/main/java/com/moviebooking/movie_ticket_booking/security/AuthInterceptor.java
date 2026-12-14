package com.moviebooking.movie_ticket_booking.security;

import com.moviebooking.movie_ticket_booking.security.AuthTokenService.AuthUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.io.IOException;
import java.util.Optional;

/**
 * Access rules for /api/**:
 *  - public:  /api/auth/**, and GET on /api/movies/**, /api/theatres/**, /api/shows/** (incl. seats)
 *  - ADMIN:   any other method on movies/theatres/shows, everything under /api/users,
 *             and GET /api/bookings (all bookings)
 *  - any logged-in user: the rest of /api/bookings/** (ownership is checked in BookingController)
 * Missing/invalid token -> 401, logged in but not allowed -> 403.
 */
@Component
@RequiredArgsConstructor
public class AuthInterceptor implements HandlerInterceptor {

    /** Request attribute holding the verified AuthUser for controllers. */
    public static final String AUTH_USER = "authUser";

    private final AuthTokenService tokenService;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws IOException {
        String method = request.getMethod();
        String path = request.getRequestURI();

        if ("OPTIONS".equals(method) || path.startsWith("/api/auth/")) return true;

        Optional<AuthUser> user = Optional.ofNullable(request.getHeader("Authorization"))
                .filter(h -> h.startsWith("Bearer "))
                .flatMap(h -> tokenService.verify(h.substring(7).trim()));
        user.ifPresent(u -> request.setAttribute(AUTH_USER, u));

        boolean catalogue = path.startsWith("/api/movies") || path.startsWith("/api/theatres") || path.startsWith("/api/shows");
        if (catalogue && "GET".equals(method)) return true;

        if (user.isEmpty()) {
            return reject(response, 401, "Please log in to continue.");
        }

        boolean adminOnly = catalogue
                || path.startsWith("/api/users")
                || ("GET".equals(method) && path.equals("/api/bookings"));
        if (adminOnly && !user.get().isAdmin()) {
            return reject(response, 403, "Admin access required.");
        }
        return true;
    }

    private boolean reject(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.getWriter().write("{\"status\":" + status + ",\"message\":\"" + message + "\"}");
        return false;
    }
}
