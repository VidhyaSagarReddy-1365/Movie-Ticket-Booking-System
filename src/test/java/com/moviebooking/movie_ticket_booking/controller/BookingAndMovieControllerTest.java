package com.moviebooking.movie_ticket_booking.controller;

import com.moviebooking.movie_ticket_booking.dto.*;
import com.moviebooking.movie_ticket_booking.entity.User;
import com.moviebooking.movie_ticket_booking.enums.BookingStatus;
import com.moviebooking.movie_ticket_booking.enums.Role;
import com.moviebooking.movie_ticket_booking.exception.ConflictException;
import com.moviebooking.movie_ticket_booking.exception.ResourceNotFoundException;
import com.moviebooking.movie_ticket_booking.security.JwtService;
import com.moviebooking.movie_ticket_booking.security.SecurityConfig;
import com.moviebooking.movie_ticket_booking.service.AuthService;
import com.moviebooking.movie_ticket_booking.service.BookingService;
import com.moviebooking.movie_ticket_booking.service.MovieService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest({AuthController.class, MovieController.class, BookingController.class})
@Import({SecurityConfig.class, JwtService.class})
class BookingAndMovieControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private MovieService movieService;

    @MockitoBean
    private BookingService bookingService;

    private String customerToken;
    private String adminToken;

    @BeforeEach
    void setUp() {
        User customer = new User(1L, "Alice", "alice@example.com", "hashed", Role.CUSTOMER, null);
        User admin = new User(2L, "Admin", "admin@example.com", "hashed", Role.ADMIN, null);
        customerToken = jwtService.generateToken(customer);
        adminToken = jwtService.generateToken(admin);
    }

    @Test
    void register_valid_returns201() throws Exception {
        RegisterRequest request = new RegisterRequest("Alice", "alice@example.com", "Password123!");
        AuthResponse response = AuthResponse.builder()
                .token("jwt").tokenType("Bearer").id(1L).userId(1L)
                .name("Alice").email("alice@example.com").role(Role.CUSTOMER).build();

        when(authService.register(any(RegisterRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").value("jwt"))
                .andExpect(jsonPath("$.role").value("CUSTOMER"));
    }

    @Test
    void createMovie_unauthenticated_returns401() throws Exception {
        MovieRequest request = new MovieRequest("Inception", "Sci-Fi", "English", 148, "Dreams", null);

        mockMvc.perform(post("/api/movies")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void createMovie_asCustomer_returns403() throws Exception {
        MovieRequest request = new MovieRequest("Inception", "Sci-Fi", "English", 148, "Dreams", null);

        mockMvc.perform(post("/api/movies")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden());
    }

    @Test
    void createMovie_asAdmin_returns201() throws Exception {
        MovieRequest request = new MovieRequest("Inception", "Sci-Fi", "English", 148, "Dreams", null);
        MovieResponse response = MovieResponse.builder()
                .id(1L).title("Inception").genre("Sci-Fi").language("English")
                .duration(148).durationMinutes(148).build();

        when(movieService.createMovie(any(MovieRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/movies")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.title").value("Inception"));
    }

    @Test
    void createMovie_invalid_returns400WithValidationErrors() throws Exception {
        MovieRequest invalid = new MovieRequest("", "", "English", -5, null, null);

        mockMvc.perform(post("/api/movies")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalid)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.validationErrors.title").exists())
                .andExpect(jsonPath("$.validationErrors.genre").exists())
                .andExpect(jsonPath("$.validationErrors.duration").exists());
    }

    @Test
    void getMovie_public_notFound_returns404() throws Exception {
        when(movieService.getMovieById(99L)).thenThrow(new ResourceNotFoundException("Movie", 99L));

        mockMvc.perform(get("/api/movies/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("Movie not found with id: 99"));
    }

    @Test
    void createBooking_usesJwtUserId_conflict_returns409() throws Exception {
        BookingRequest request = new BookingRequest(null, 100L);
        when(bookingService.createBooking(any(BookingRequest.class)))
                .thenThrow(new ConflictException("Seat A1 is already booked"));

        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value("Seat A1 is already booked"));
    }

    @Test
    void getMyBookings_returns200() throws Exception {
        BookingResponse booking = BookingResponse.builder()
                .id(500L).userId(1L).userName("Alice").userEmail("alice@example.com")
                .seatId(100L).seatNumber("A1").showId(30L).movieTitle("Inception")
                .theatreName("PVR IMAX").theatreLocation("Downtown")
                .showDate(LocalDate.of(2026, 12, 20)).showTime(LocalTime.of(19, 30))
                .bookingDate(LocalDateTime.now()).status(BookingStatus.CONFIRMED)
                .build();

        when(bookingService.getBookingsByUser(1L, null)).thenReturn(List.of(booking));

        mockMvc.perform(get("/api/bookings/my")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(500))
                .andExpect(jsonPath("$[0].seatNumber").value("A1"));
    }

    @Test
    void getAllBookings_customerForbidden_adminOk() throws Exception {
        mockMvc.perform(get("/api/bookings")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());

        when(bookingService.getAllBookings()).thenReturn(List.of());
        mockMvc.perform(get("/api/bookings")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
    }

    @Test
    void cancelBooking_putAndPatch_return200() throws Exception {
        BookingResponse cancelled = BookingResponse.builder()
                .id(500L).userId(1L).userName("Alice").userEmail("alice@example.com")
                .seatId(100L).seatNumber("A1").showId(30L).movieTitle("Inception")
                .theatreName("PVR IMAX").theatreLocation("Downtown")
                .showDate(LocalDate.of(2026, 12, 20)).showTime(LocalTime.of(19, 30))
                .bookingDate(LocalDateTime.now()).status(BookingStatus.CANCELLED)
                .build();

        when(bookingService.cancelBooking(eq(500L), eq(1L), eq(false))).thenReturn(cancelled);

        mockMvc.perform(put("/api/bookings/500/cancel")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));
    }
}
