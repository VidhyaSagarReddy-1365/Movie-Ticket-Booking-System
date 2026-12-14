package com.moviebooking.movie_ticket_booking.service;

import com.moviebooking.movie_ticket_booking.dto.MovieRequest;
import com.moviebooking.movie_ticket_booking.dto.MovieResponse;
import com.moviebooking.movie_ticket_booking.entity.Movie;
import com.moviebooking.movie_ticket_booking.exception.ConflictException;
import com.moviebooking.movie_ticket_booking.exception.ResourceNotFoundException;
import com.moviebooking.movie_ticket_booking.repository.MovieRepository;
import com.moviebooking.movie_ticket_booking.repository.ShowRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class MovieService {

    private final MovieRepository movieRepository;
    private final ShowRepository showRepository;

    @Transactional
    public MovieResponse createMovie(MovieRequest request) {
        Movie movie = new Movie();
        applyRequest(movie, request);
        return toResponse(movieRepository.save(movie));
    }

    @Transactional(readOnly = true)
    public List<MovieResponse> getAllMovies(String genre, String language, String title) {
        return movieRepository.findAll().stream()
                .filter(m -> genre == null || genre.isBlank()
                        || m.getGenre().equalsIgnoreCase(genre.trim()))
                .filter(m -> language == null || language.isBlank()
                        || m.getLanguage().equalsIgnoreCase(language.trim()))
                .filter(m -> title == null || title.isBlank()
                        || m.getTitle().toLowerCase().contains(title.trim().toLowerCase()))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public MovieResponse getMovieById(Long id) {
        return toResponse(findMovieOrThrow(id));
    }

    @Transactional
    public MovieResponse updateMovie(Long id, MovieRequest request) {
        Movie movie = findMovieOrThrow(id);
        applyRequest(movie, request);
        return toResponse(movieRepository.save(movie));
    }

    @Transactional
    public void deleteMovie(Long id) {
        Movie movie = findMovieOrThrow(id);
        if (!showRepository.findByMovieId(id).isEmpty()) {
            throw new ConflictException("Cannot delete movie with existing shows");
        }
        movieRepository.delete(movie);
    }

    Movie findMovieOrThrow(Long id) {
        return movieRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Movie", id));
    }

    private void applyRequest(Movie movie, MovieRequest request) {
        movie.setTitle(request.getTitle().trim());
        movie.setGenre(request.getGenre().trim());
        movie.setLanguage(request.getLanguage().trim());
        movie.setDuration(request.getDuration());
        movie.setDescription(request.getDescription());
        movie.setPosterUrl(request.getPosterUrl());
    }

    private MovieResponse toResponse(Movie movie) {
        return MovieResponse.builder()
                .id(movie.getId())
                .title(movie.getTitle())
                .genre(movie.getGenre())
                .language(movie.getLanguage())
                .duration(movie.getDuration())
                .durationMinutes(movie.getDuration())
                .description(movie.getDescription())
                .posterUrl(movie.getPosterUrl())
                .build();
    }
}
