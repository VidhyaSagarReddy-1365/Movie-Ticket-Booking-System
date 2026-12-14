package com.moviebooking.movie_ticket_booking.service;

import com.moviebooking.movie_ticket_booking.dto.CreateSeatsRequest;
import com.moviebooking.movie_ticket_booking.dto.ShowRequest;
import com.moviebooking.movie_ticket_booking.dto.ShowResponse;
import com.moviebooking.movie_ticket_booking.entity.Movie;
import com.moviebooking.movie_ticket_booking.entity.Seat;
import com.moviebooking.movie_ticket_booking.entity.Show;
import com.moviebooking.movie_ticket_booking.entity.Theatre;
import com.moviebooking.movie_ticket_booking.exception.ConflictException;
import com.moviebooking.movie_ticket_booking.repository.BookingRepository;
import com.moviebooking.movie_ticket_booking.repository.SeatRepository;
import com.moviebooking.movie_ticket_booking.repository.ShowRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ShowAndSeatServiceTest {

    @Mock
    private ShowRepository showRepository;
    @Mock
    private SeatRepository seatRepository;
    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private MovieService movieService;
    @Mock
    private TheatreService theatreService;

    private SeatService seatService;
    private ShowService showService;

    private Movie movie;
    private Theatre theatre;

    @BeforeEach
    void setUp() {
        seatService = new SeatService(seatRepository, showRepository);
        showService = new ShowService(
                showRepository, seatRepository, bookingRepository, movieService, theatreService, seatService);
        movie = new Movie(1L, "Interstellar", "Sci-Fi", "English", 169, "Space", null);
        theatre = new Theatre(2L, "INOX", "Mall");
    }

    @Test
    void createShow_withRowsAndSeatsPerRow_generatesSeats() {
        LocalDate date = LocalDate.of(2026, 12, 25);
        LocalTime time = LocalTime.of(18, 0);
        ShowRequest request = new ShowRequest(1L, 2L, date, time, 2, 3, null);

        when(movieService.findMovieOrThrow(1L)).thenReturn(movie);
        when(theatreService.findTheatreOrThrow(2L)).thenReturn(theatre);
        when(showRepository.existsByTheatreIdAndShowDateAndShowTime(2L, date, time)).thenReturn(false);
        when(showRepository.save(any(Show.class))).thenAnswer(inv -> {
            Show s = inv.getArgument(0);
            s.setId(10L);
            return s;
        });
        when(seatRepository.findByShowId(10L)).thenReturn(List.of());
        when(seatRepository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));

        ShowResponse response = showService.createShow(request);

        assertEquals(10L, response.getId());
        assertEquals("Interstellar", response.getMovieTitle());
        verify(seatRepository).saveAll(argThat(seats -> {
            List<Seat> list = (List<Seat>) seats;
            return list.size() == 6
                    && list.get(0).getSeatNumber().equals("A1")
                    && list.get(5).getSeatNumber().equals("B3");
        }));
    }

    @Test
    void createShow_withoutSeatConfig_generatesDefault30Seats() {
        LocalDate date = LocalDate.of(2026, 12, 26);
        LocalTime time = LocalTime.of(21, 0);
        ShowRequest request = new ShowRequest(1L, 2L, date, time, null, null, null);

        when(movieService.findMovieOrThrow(1L)).thenReturn(movie);
        when(theatreService.findTheatreOrThrow(2L)).thenReturn(theatre);
        when(showRepository.existsByTheatreIdAndShowDateAndShowTime(2L, date, time)).thenReturn(false);
        when(showRepository.save(any(Show.class))).thenAnswer(inv -> {
            Show s = inv.getArgument(0);
            s.setId(11L);
            return s;
        });
        when(seatRepository.findByShowId(11L)).thenReturn(List.of());
        when(seatRepository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));

        ShowResponse response = showService.createShow(request);

        assertEquals(11L, response.getId());
        verify(seatRepository).saveAll(argThat(seats -> ((List<Seat>) seats).size() == 30));
    }

    @Test
    void createShow_duplicateSlot_throwsConflict() {
        LocalDate date = LocalDate.of(2026, 12, 25);
        LocalTime time = LocalTime.of(18, 0);
        ShowRequest request = new ShowRequest(1L, 2L, date, time, null, null, null);

        when(movieService.findMovieOrThrow(1L)).thenReturn(movie);
        when(theatreService.findTheatreOrThrow(2L)).thenReturn(theatre);
        when(showRepository.existsByTheatreIdAndShowDateAndShowTime(2L, date, time)).thenReturn(true);

        assertThrows(ConflictException.class, () -> showService.createShow(request));
        verify(showRepository, never()).save(any());
    }

    @Test
    void deleteShow_withBookings_throwsConflict() {
        Show show = new Show(10L, movie, theatre, LocalDate.of(2026, 12, 25), LocalTime.of(18, 0));
        when(showRepository.findById(10L)).thenReturn(Optional.of(show));
        when(bookingRepository.existsBySeatShowId(10L)).thenReturn(true);

        assertThrows(ConflictException.class, () -> showService.deleteShow(10L));
        verify(showRepository, never()).delete(any());
    }

    @Test
    void addSeatsToShow_duplicateSeatNumber_throwsConflict() {
        Show show = new Show(10L, movie, theatre, LocalDate.of(2026, 12, 25), LocalTime.of(18, 0));
        Seat existing = new Seat(1L, show, "A1", true);

        when(showRepository.findById(10L)).thenReturn(Optional.of(show));
        when(seatRepository.findByShowId(10L)).thenReturn(List.of(existing));

        CreateSeatsRequest request = new CreateSeatsRequest(null, null, List.of("a1", "A2"));
        assertThrows(ConflictException.class, () -> seatService.addSeatsToShow(10L, request));
    }
}
