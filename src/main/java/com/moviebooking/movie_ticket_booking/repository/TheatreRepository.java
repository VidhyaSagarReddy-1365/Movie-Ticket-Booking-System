package com.moviebooking.movie_ticket_booking.repository;

import com.moviebooking.movie_ticket_booking.entity.Theatre;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface TheatreRepository
        extends JpaRepository<Theatre, Long> {

}