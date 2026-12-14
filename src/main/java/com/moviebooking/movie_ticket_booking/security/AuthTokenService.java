package com.moviebooking.movie_ticket_booking.security;

import com.moviebooking.movie_ticket_booking.enums.Role;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;

/**
 * Issues and verifies small signed tokens: base64url("userId:role:expiresAt") + "." + HMAC-SHA256.
 *
 * Kept dependency-free on purpose (no Spring Security / JWT library yet). The signing key comes
 * from the app.auth.secret property; when it is not set, a random key is generated at startup,
 * so tokens stop working after a restart and users simply log in again.
 */
@Component
public class AuthTokenService {

    private static final Logger log = LoggerFactory.getLogger(AuthTokenService.class);
    private static final Duration TOKEN_LIFETIME = Duration.ofHours(12);
    private static final Base64.Encoder B64 = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder B64_DECODE = Base64.getUrlDecoder();

    private final byte[] key;

    public AuthTokenService(@Value("${app.auth.secret:}") String secret) {
        if (secret == null || secret.isBlank()) {
            byte[] random = new byte[32];
            new SecureRandom().nextBytes(random);
            this.key = random;
            log.warn("app.auth.secret is not set: using a random signing key, tokens reset on restart");
        } else {
            this.key = secret.getBytes(StandardCharsets.UTF_8);
        }
    }

    public record AuthUser(Long userId, Role role) {
        public boolean isAdmin() {
            return role == Role.ADMIN;
        }
    }

    public String issue(Long userId, Role role) {
        long expiresAt = Instant.now().plus(TOKEN_LIFETIME).getEpochSecond();
        String payload = B64.encodeToString((userId + ":" + role + ":" + expiresAt).getBytes(StandardCharsets.UTF_8));
        return payload + "." + sign(payload);
    }

    /** Returns the user if the token is well-formed, correctly signed and not expired. */
    public Optional<AuthUser> verify(String token) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 2) return Optional.empty();
            byte[] expected = sign(parts[0]).getBytes(StandardCharsets.UTF_8);
            if (!MessageDigest.isEqual(expected, parts[1].getBytes(StandardCharsets.UTF_8))) return Optional.empty();

            String[] fields = new String(B64_DECODE.decode(parts[0]), StandardCharsets.UTF_8).split(":");
            if (fields.length != 3 || Instant.now().getEpochSecond() > Long.parseLong(fields[2])) return Optional.empty();
            return Optional.of(new AuthUser(Long.parseLong(fields[0]), Role.valueOf(fields[1])));
        } catch (RuntimeException e) {
            return Optional.empty();
        }
    }

    private String sign(String payload) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(key, "HmacSHA256"));
            return B64.encodeToString(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("Cannot sign token", e);
        }
    }
}
