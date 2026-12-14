package com.moviebooking.movie_ticket_booking.repository;

import com.moviebooking.movie_ticket_booking.entity.Show;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.time.LocalDate;
import java.time.LocalTime;

@Repository
public interface ShowRepository
        extends JpaRepository<Show, Long> {

    List<Show> findByMovieId(Long movieId);

    List<Show> findByTheatreId(Long theatreId);

    List<Show> findByTheatreIdAndShowDate(
            Long theatreId, LocalDate showDate);

    boolean existsByTheatreIdAndShowDateAndShowTime(
            Long theatreId, LocalDate showDate, LocalTime showTime);

    boolean existsByTheatreIdAndShowDateAndShowTimeAndIdNot(
            Long theatreId, LocalDate showDate, LocalTime showTime, Long id);
}