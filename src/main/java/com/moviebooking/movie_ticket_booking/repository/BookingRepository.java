package com.moviebooking.movie_ticket_booking.repository;

import com.moviebooking.movie_ticket_booking.entity.Booking;
import com.moviebooking.movie_ticket_booking.enums.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BookingRepository
        extends JpaRepository<Booking, Long> {

    List<Booking> findByUserId(Long userId);

    List<Booking> findByUserIdAndStatus(
            Long userId, BookingStatus status);

    boolean existsBySeatIdAndStatus(
            Long seatId, BookingStatus status);

    boolean existsBySeatShowId(Long showId);

    boolean existsBySeatShowIdAndStatus(Long showId, BookingStatus status);
}