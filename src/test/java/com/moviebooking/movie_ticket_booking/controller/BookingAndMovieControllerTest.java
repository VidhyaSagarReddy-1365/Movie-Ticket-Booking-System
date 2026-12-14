package com.moviebooking.movie_ticket_booking.controller;

import com.moviebooking.movie_ticket_booking.dto.BookingRequest;
import com.moviebooking.movie_ticket_booking.dto.BookingResponse;
import com.moviebooking.movie_ticket_booking.dto.MovieRequest;
import com.moviebooking.movie_ticket_booking.dto.MovieResponse;
import com.moviebooking.movie_ticket_booking.enums.BookingStatus;
import com.moviebooking.movie_ticket_booking.enums.Role;
import com.moviebooking.movie_ticket_booking.security.AuthTokenService;
import com.moviebooking.movie_ticket_booking.exception.ConflictException;
import com.moviebooking.movie_ticket_booking.exception.ResourceNotFoundException;
import com.moviebooking.movie_ticket_booking.service.BookingService;
import com.moviebooking.movie_ticket_booking.service.MovieService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Import;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest({MovieController.class, BookingController.class})
@Import(AuthTokenService.class)
class BookingAndMovieControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private MovieService movieService;

    @MockitoBean
    private BookingService bookingService;

    @Autowired
    private AuthTokenService tokenService;

    /** Admin-signed "Authorization" header value; admins pass every access rule. */
    private String admin() {
        return "Bearer " + tokenService.issue(99L, Role.ADMIN);
    }

    @Test
    void adminEndpoint_withoutToken_returns401() throws Exception {
        mockMvc.perform(post("/api/movies").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void adminEndpoint_withCustomerToken_returns403() throws Exception {
        mockMvc.perform(post("/api/movies")
                        .header("Authorization", "Bearer " + tokenService.issue(5L, Role.CUSTOMER))
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void publicCatalogue_withoutToken_isAllowed() throws Exception {
        when(movieService.getAllMovies(null, null, null)).thenReturn(java.util.List.of());
        mockMvc.perform(get("/api/movies")).andExpect(status().isOk());
    }

    @Test
    void createMovie_valid_returns201() throws Exception {
        MovieRequest request = new MovieRequest("Inception", "Sci-Fi", "English", 148, "Dreams", null);
        MovieResponse response = MovieResponse.builder()
                .id(1L).title("Inception").genre("Sci-Fi").language("English").duration(148).build();

        when(movieService.createMovie(any(MovieRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/movies")
                        .header("Authorization", admin())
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
                        .header("Authorization", admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalid)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.validationErrors.title").exists())
                .andExpect(jsonPath("$.validationErrors.genre").exists())
                .andExpect(jsonPath("$.validationErrors.duration").exists());
    }

    @Test
    void getMovie_notFound_returns404() throws Exception {
        when(movieService.getMovieById(99L)).thenThrow(new ResourceNotFoundException("Movie", 99L));

        mockMvc.perform(get("/api/movies/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("Movie not found with id: 99"));
    }

    @Test
    void createBooking_conflict_returns409() throws Exception {
        BookingRequest request = new BookingRequest(1L, 100L);
        when(bookingService.createBooking(any(BookingRequest.class)))
                .thenThrow(new ConflictException("Seat A1 is already booked"));

        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value("Seat A1 is already booked"));
    }

    @Test
    void cancelBooking_returns200() throws Exception {
        BookingResponse cancelled = BookingResponse.builder()
                .id(500L)
                .userId(1L)
                .userName("Alice")
                .seatId(100L)
                .seatNumber("A1")
                .showId(30L)
                .movieTitle("Inception")
                .theatreName("PVR IMAX")
                .theatreLocation("Downtown")
                .showDate(LocalDate.of(2026, 12, 20))
                .showTime(LocalTime.of(19, 30))
                .bookingDate(LocalDateTime.now())
                .status(BookingStatus.CANCELLED)
                .build();

        when(bookingService.cancelBooking(500L)).thenReturn(cancelled);

        mockMvc.perform(patch("/api/bookings/500/cancel").header("Authorization", admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));
    }
}
