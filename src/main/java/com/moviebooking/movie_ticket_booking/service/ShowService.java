package com.moviebooking.movie_ticket_booking.service;

import com.moviebooking.movie_ticket_booking.dto.ShowRequest;
import com.moviebooking.movie_ticket_booking.dto.ShowResponse;
import com.moviebooking.movie_ticket_booking.entity.Movie;
import com.moviebooking.movie_ticket_booking.entity.Seat;
import com.moviebooking.movie_ticket_booking.entity.Show;
import com.moviebooking.movie_ticket_booking.entity.Theatre;
import com.moviebooking.movie_ticket_booking.enums.BookingStatus;
import com.moviebooking.movie_ticket_booking.exception.BadRequestException;
import com.moviebooking.movie_ticket_booking.exception.ConflictException;
import com.moviebooking.movie_ticket_booking.exception.ResourceNotFoundException;
import com.moviebooking.movie_ticket_booking.repository.BookingRepository;
import com.moviebooking.movie_ticket_booking.repository.SeatRepository;
import com.moviebooking.movie_ticket_booking.repository.ShowRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ShowService {

    private static final int DEFAULT_ROWS = 3;
    private static final int DEFAULT_SEATS_PER_ROW = 10;

    private final ShowRepository showRepository;
    private final SeatRepository seatRepository;
    private final BookingRepository bookingRepository;
    private final MovieService movieService;
    private final TheatreService theatreService;
    private final SeatService seatService;

    @Transactional
    public ShowResponse createShow(ShowRequest request) {
        Movie movie = movieService.findMovieOrThrow(request.getMovieId());
        Theatre theatre = theatreService.findTheatreOrThrow(request.getTheatreId());
        rejectPastShow(request.getShowDate(), request.getShowTime());

        if (showRepository.existsByTheatreIdAndShowDateAndShowTime(
                theatre.getId(), request.getShowDate(), request.getShowTime())) {
            throw new ConflictException("A show is already scheduled at this theatre, date, and time");
        }

        // No seat layout given -> the standard 30 seats: rows A-C x 10 (A1..C10), all available.
        boolean noLayout = request.getRows() == null && request.getSeatsPerRow() == null
                && (request.getSeatNumbers() == null || request.getSeatNumbers().isEmpty());
        List<String> seatNumbers = noLayout
                ? seatService.resolveSeatNumbers(DEFAULT_ROWS, DEFAULT_SEATS_PER_ROW, null)
                : seatService.resolveSeatNumbers(request.getRows(), request.getSeatsPerRow(), request.getSeatNumbers());

        Show show = new Show();
        show.setMovie(movie);
        show.setTheatre(theatre);
        show.setShowDate(request.getShowDate());
        show.setShowTime(request.getShowTime());

        Show savedShow = showRepository.save(show);
        if (!seatNumbers.isEmpty()) {
            seatService.createSeatsForShow(savedShow, seatNumbers);
        }

        return toResponse(savedShow);
    }

    @Transactional(readOnly = true)
    public List<ShowResponse> getAllShows() {
        return showRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ShowResponse getShowById(Long id) {
        Show show = showRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Show", id));
        return toResponse(show);
    }

    @Transactional(readOnly = true)
    public List<ShowResponse> getShowsByMovie(Long movieId) {
        movieService.findMovieOrThrow(movieId);
        return showRepository.findByMovieId(movieId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ShowResponse> getShowsByTheatre(Long theatreId, LocalDate date) {
        theatreService.findTheatreOrThrow(theatreId);
        List<Show> shows = (date != null)
                ? showRepository.findByTheatreIdAndShowDate(theatreId, date)
                : showRepository.findByTheatreId(theatreId);
        return shows.stream()
                .map(this::toResponse)
                .toList();
    }

    /**
     * Change a show's movie, theatre, date or time. Seats are kept.
     * Blocked while the show has CONFIRMED bookings, so customers' tickets never change under them.
     */
    @Transactional
    public ShowResponse updateShow(Long id, ShowRequest request) {
        Show show = showRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Show", id));
        if (bookingRepository.existsBySeatShowIdAndStatus(id, BookingStatus.CONFIRMED)) {
            throw new ConflictException("Cannot edit a show with active bookings. Cancel its bookings first.");
        }
        Movie movie = movieService.findMovieOrThrow(request.getMovieId());
        Theatre theatre = theatreService.findTheatreOrThrow(request.getTheatreId());
        rejectPastShow(request.getShowDate(), request.getShowTime());
        boolean slotChanged = !theatre.getId().equals(show.getTheatre().getId())
                || !request.getShowDate().equals(show.getShowDate())
                || !request.getShowTime().equals(show.getShowTime());
        if (slotChanged && showRepository.existsByTheatreIdAndShowDateAndShowTime(
                theatre.getId(), request.getShowDate(), request.getShowTime())) {
            throw new ConflictException("A show is already scheduled at this theatre, date, and time");
        }
        show.setMovie(movie);
        show.setTheatre(theatre);
        show.setShowDate(request.getShowDate());
        show.setShowTime(request.getShowTime());
        return toResponse(showRepository.save(show));
    }

    private static void rejectPastShow(LocalDate date, LocalTime time) {
        if (LocalDateTime.of(date, time).isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Show date and time cannot be in the past");
        }
    }

    @Transactional
    public void deleteShow(Long id) {
        Show show = showRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Show", id));

        if (bookingRepository.existsBySeatShowId(id)) {
            throw new ConflictException("Cannot delete a show that has bookings (including cancelled ones).");
        }

        List<Seat> seats = seatRepository.findByShowId(id);
        if (!seats.isEmpty()) {
            seatRepository.deleteAll(seats);
        }
        showRepository.delete(show);
    }

    private ShowResponse toResponse(Show show) {
        List<Seat> seats = seatRepository.findByShowId(show.getId());
        int totalSeats = seats.size();
        int availableSeats = (int) seats.stream().filter(Seat::isAvailable).count();

        return ShowResponse.builder()
                .id(show.getId())
                .movieId(show.getMovie().getId())
                .movieTitle(show.getMovie().getTitle())
                .theatreId(show.getTheatre().getId())
                .theatreName(show.getTheatre().getName())
                .theatreLocation(show.getTheatre().getLocation())
                .showDate(show.getShowDate())
                .showTime(show.getShowTime())
                .totalSeats(totalSeats)
                .availableSeats(availableSeats)
                .build();
    }
}
