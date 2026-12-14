package com.moviebooking.movie_ticket_booking.service;

import com.moviebooking.movie_ticket_booking.dto.CreateSeatsRequest;
import com.moviebooking.movie_ticket_booking.dto.SeatResponse;
import com.moviebooking.movie_ticket_booking.entity.Seat;
import com.moviebooking.movie_ticket_booking.entity.Show;
import com.moviebooking.movie_ticket_booking.exception.BadRequestException;
import com.moviebooking.movie_ticket_booking.exception.ConflictException;
import com.moviebooking.movie_ticket_booking.exception.ResourceNotFoundException;
import com.moviebooking.movie_ticket_booking.repository.SeatRepository;
import com.moviebooking.movie_ticket_booking.repository.ShowRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SeatService {

    private final SeatRepository seatRepository;
    private final ShowRepository showRepository;

    @Transactional
    public List<SeatResponse> addSeatsToShow(Long showId, CreateSeatsRequest request) {
        Show show = showRepository.findById(showId)
                .orElseThrow(() -> new ResourceNotFoundException("Show", showId));

        List<String> requestedSeats = resolveSeatNumbers(
                request.getRows(), request.getSeatsPerRow(), request.getSeatNumbers());
        if (requestedSeats.isEmpty()) {
            throw new BadRequestException("Provide either seatNumbers or both rows and seatsPerRow");
        }

        return createSeatsForShow(show, requestedSeats).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SeatResponse> getSeatsByShow(Long showId, boolean availableOnly) {
        if (!showRepository.existsById(showId)) {
            throw new ResourceNotFoundException("Show", showId);
        }
        List<Seat> seats = availableOnly
                ? seatRepository.findByShowIdAndAvailableTrue(showId)
                : seatRepository.findByShowId(showId);
        return seats.stream()
                .map(this::toResponse)
                .toList();
    }

    List<Seat> createSeatsForShow(Show show, List<String> seatNumbers) {
        Set<String> existingNumbers = seatRepository.findByShowId(show.getId()).stream()
                .map(s -> s.getSeatNumber().toUpperCase())
                .collect(Collectors.toSet());

        List<Seat> seatsToSave = new ArrayList<>();
        for (String seatNumber : seatNumbers) {
            if (existingNumbers.contains(seatNumber)) {
                throw new ConflictException("Seat already exists for this show: " + seatNumber);
            }
            Seat seat = new Seat();
            seat.setShow(show);
            seat.setSeatNumber(seatNumber);
            seat.setAvailable(true);
            seatsToSave.add(seat);
        }
        return seatRepository.saveAll(seatsToSave);
    }

    List<String> resolveSeatNumbers(Integer rows, Integer seatsPerRow, List<String> seatNumbers) {
        if (seatNumbers != null && !seatNumbers.isEmpty()) {
            Set<String> unique = new LinkedHashSet<>();
            for (String raw : seatNumbers) {
                if (raw == null || raw.isBlank()) {
                    throw new BadRequestException("Seat number must not be blank");
                }
                String normalized = raw.trim().toUpperCase();
                if (!unique.add(normalized)) {
                    throw new BadRequestException("Duplicate seat number in request: " + normalized);
                }
            }
            return new ArrayList<>(unique);
        }

        if (rows == null && seatsPerRow == null) {
            return List.of();
        }
        if (rows == null || seatsPerRow == null) {
            throw new BadRequestException("Both rows and seatsPerRow must be provided together");
        }
        if (rows < 1 || rows > 26 || seatsPerRow < 1 || seatsPerRow > 50) {
            throw new BadRequestException("Rows must be 1..26 and seatsPerRow must be 1..50");
        }

        List<String> generated = new ArrayList<>(rows * seatsPerRow);
        for (int r = 0; r < rows; r++) {
            char rowLabel = (char) ('A' + r);
            for (int c = 1; c <= seatsPerRow; c++) {
                generated.add(rowLabel + String.valueOf(c));
            }
        }
        return generated;
    }

    private SeatResponse toResponse(Seat seat) {
        return SeatResponse.builder()
                .id(seat.getId())
                .showId(seat.getShow().getId())
                .seatNumber(seat.getSeatNumber())
                .available(seat.isAvailable())
                .booked(!seat.isAvailable())
                .build();
    }
}
