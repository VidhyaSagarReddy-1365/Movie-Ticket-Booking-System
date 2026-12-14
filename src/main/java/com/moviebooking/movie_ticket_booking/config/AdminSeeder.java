package com.moviebooking.movie_ticket_booking.config;

import com.moviebooking.movie_ticket_booking.entity.User;
import com.moviebooking.movie_ticket_booking.enums.Role;
import com.moviebooking.movie_ticket_booking.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Makes sure an ADMIN account exists at startup.
 *
 * Runs only when both app.seed.admin-email and app.seed.admin-password are set
 * (e.g. in the git-ignored application-local.properties or as environment variables
 * APP_SEED_ADMIN_EMAIL / APP_SEED_ADMIN_PASSWORD), so no credentials live in the repo.
 * Creates the user if missing, otherwise promotes it to ADMIN. The password of an existing user is not changed.
 */
@Component
@RequiredArgsConstructor
public class AdminSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminSeeder.class);

    private final UserRepository userRepository;

    @Value("${app.seed.admin-email:}")
    private String adminEmail;

    @Value("${app.seed.admin-password:}")
    private String adminPassword;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (adminEmail.isBlank() || adminPassword.isBlank()) {
            return;
        }
        String email = adminEmail.trim().toLowerCase();
        User admin = userRepository.findByEmail(email).orElseGet(() -> {
            User user = new User();
            user.setName("Admin");
            user.setEmail(email);
            user.setPassword(adminPassword);
            return user;
        });
        if (admin.getId() == null || admin.getRole() != Role.ADMIN) {
            admin.setRole(Role.ADMIN);
            userRepository.save(admin);
            log.info("Seeded admin account {}", email);
        }
    }
}
