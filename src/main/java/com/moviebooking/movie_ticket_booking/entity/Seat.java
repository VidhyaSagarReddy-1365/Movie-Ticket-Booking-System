package com.moviebooking.movie_ticket_booking.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "seats",
    uniqueConstraints = @UniqueConstraint(
        columnNames = {"show_id", "seat_number"}
    )
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Seat {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "show_id", nullable = false)
    private Show show;

    @Column(name = "seat_number", nullable = false)
    private String seatNumber;

    @Column(nullable = false)
    private boolean available = true;
}