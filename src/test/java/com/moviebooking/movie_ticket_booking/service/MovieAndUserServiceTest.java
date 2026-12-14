package com.moviebooking.movie_ticket_booking.service;

import com.moviebooking.movie_ticket_booking.dto.CreateUserRequest;
import com.moviebooking.movie_ticket_booking.dto.MovieResponse;
import com.moviebooking.movie_ticket_booking.dto.UserResponse;
import com.moviebooking.movie_ticket_booking.entity.Movie;
import com.moviebooking.movie_ticket_booking.entity.Show;
import com.moviebooking.movie_ticket_booking.entity.User;
import com.moviebooking.movie_ticket_booking.enums.Role;
import com.moviebooking.movie_ticket_booking.exception.ConflictException;
import com.moviebooking.movie_ticket_booking.repository.BookingRepository;
import com.moviebooking.movie_ticket_booking.repository.MovieRepository;
import com.moviebooking.movie_ticket_booking.repository.ShowRepository;
import com.moviebooking.movie_ticket_booking.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MovieAndUserServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private MovieRepository movieRepository;
    @Mock
    private ShowRepository showRepository;

    @InjectMocks
    private UserService userService;
    @InjectMocks
    private MovieService movieService;

    @Test
    void createUser_normalizesEmailAndDefaultsRole() {
        CreateUserRequest request = new CreateUserRequest("Bob", "Bob@Example.com", "pass1234", null);
        when(userRepository.existsByEmail("bob@example.com")).thenReturn(false);
        when(passwordEncoder.encode("pass1234")).thenReturn("$2a$12$encoded");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(1L);
            return u;
        });

        UserResponse response = userService.createUser(request);

        assertEquals(1L, response.getId());
        assertEquals("bob@example.com", response.getEmail());
        assertEquals(Role.CUSTOMER, response.getRole());
    }

    @Test
    void createUser_duplicateEmail_throwsConflict() {
        when(userRepository.existsByEmail("bob@example.com")).thenReturn(true);

        assertThrows(ConflictException.class,
                () -> userService.createUser(new CreateUserRequest("Bob", "bob@example.com", "pass123", null)));
    }

    @Test
    void getAllMovies_filtersByGenreLanguageAndTitle() {
        Movie m1 = new Movie(1L, "Dune Part Two", "Sci-Fi", "English", 166, null, null);
        Movie m2 = new Movie(2L, "RRR", "Action", "Telugu", 182, null, null);
        when(movieRepository.findAll()).thenReturn(List.of(m1, m2));

        List<MovieResponse> filtered = movieService.getAllMovies("sci-fi", "english", "dune");

        assertEquals(1, filtered.size());
        assertEquals("Dune Part Two", filtered.get(0).getTitle());
    }

    @Test
    void deleteMovie_withShows_throwsConflict() {
        Movie m1 = new Movie(1L, "Dune", "Sci-Fi", "English", 155, null, null);
        when(movieRepository.findById(1L)).thenReturn(java.util.Optional.of(m1));
        when(showRepository.findByMovieId(1L)).thenReturn(List.of(new Show()));

        assertThrows(ConflictException.class, () -> movieService.deleteMovie(1L));
    }
}
