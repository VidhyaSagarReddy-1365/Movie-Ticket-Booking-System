package com.moviebooking.movie_ticket_booking.service;

import com.moviebooking.movie_ticket_booking.dto.TheatreRequest;
import com.moviebooking.movie_ticket_booking.dto.TheatreResponse;
import com.moviebooking.movie_ticket_booking.entity.Theatre;
import com.moviebooking.movie_ticket_booking.exception.ConflictException;
import com.moviebooking.movie_ticket_booking.exception.ResourceNotFoundException;
import com.moviebooking.movie_ticket_booking.repository.ShowRepository;
import com.moviebooking.movie_ticket_booking.repository.TheatreRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class TheatreService {

    private final TheatreRepository theatreRepository;
    private final ShowRepository showRepository;

    @Transactional
    public TheatreResponse createTheatre(TheatreRequest request) {
        Theatre theatre = new Theatre();
        theatre.setName(request.getName().trim());
        theatre.setLocation(request.getLocation().trim());
        return toResponse(theatreRepository.save(theatre));
    }

    @Transactional(readOnly = true)
    public List<TheatreResponse> getAllTheatres() {
        return theatreRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public TheatreResponse getTheatreById(Long id) {
        return toResponse(findTheatreOrThrow(id));
    }

    @Transactional
    public TheatreResponse updateTheatre(Long id, TheatreRequest request) {
        Theatre theatre = findTheatreOrThrow(id);
        theatre.setName(request.getName().trim());
        theatre.setLocation(request.getLocation().trim());
        return toResponse(theatreRepository.save(theatre));
    }

    @Transactional
    public void deleteTheatre(Long id) {
        Theatre theatre = findTheatreOrThrow(id);
        if (!showRepository.findByTheatreId(id).isEmpty()) {
            throw new ConflictException("Cannot delete a theatre that still has shows. Delete its shows first.");
        }
        theatreRepository.delete(theatre);
    }

    Theatre findTheatreOrThrow(Long id) {
        return theatreRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Theatre", id));
    }

    private TheatreResponse toResponse(Theatre theatre) {
        return TheatreResponse.builder()
                .id(theatre.getId())
                .name(theatre.getName())
                .location(theatre.getLocation())
                .build();
    }
}
