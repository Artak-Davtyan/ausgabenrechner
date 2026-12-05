package de.ausgabenrechner.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import de.ausgabenrechner.user.User;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidationException;
import org.springframework.test.util.ReflectionTestUtils;

class TokenServiceTest {

    private final JwtProperties properties =
            new JwtProperties("test-schluessel-mit-mindestens-32-bytes!!", Duration.ofDays(30));
    private final JwtConfig config = new JwtConfig();
    private final JwtDecoder decoder = config.jwtDecoder(properties);

    @Test
    void tokenEnthaeltNutzerIdUndLaesstSichPruefen() {
        TokenService service = new TokenService(config.jwtEncoder(properties), properties);

        TokenResponse response = service.issue(user(42L, "a@example.com"));
        Jwt jwt = decoder.decode(response.token());

        assertThat(jwt.getSubject()).isEqualTo("42");
        assertThat(jwt.getClaimAsString("email")).isEqualTo("a@example.com");
        assertThat(response.tokenType()).isEqualTo("Bearer");
        assertThat(response.expiresAt()).isEqualTo(jwt.getExpiresAt());
    }

    @Test
    void abgelaufenesTokenWirdAbgelehnt() {
        Clock vor31Tagen = Clock.fixed(Instant.now().minus(Duration.ofDays(31)), ZoneOffset.UTC);
        TokenService service = new TokenService(config.jwtEncoder(properties), properties, vor31Tagen);

        String token = service.issue(user(1L, "a@example.com")).token();

        assertThatThrownBy(() -> decoder.decode(token)).isInstanceOf(JwtValidationException.class);
    }

    @Test
    void tokenMitAnderemSchluesselWirdAbgelehnt() {
        JwtProperties fremd = new JwtProperties("ein-ganz-anderer-schluessel-mit-32-bytes", Duration.ofDays(1));
        String token = new TokenService(config.jwtEncoder(fremd), fremd).issue(user(1L, "a@example.com")).token();

        assertThatThrownBy(() -> decoder.decode(token)).isInstanceOf(Exception.class);
    }

    @Test
    void zuKurzerSchluesselWirdBeimStartAbgelehnt() {
        assertThatThrownBy(() -> new JwtProperties("zu-kurz", Duration.ofDays(1)))
                .isInstanceOf(IllegalStateException.class);
    }

    private static User user(long id, String email) {
        User user = new User(email, "{noop}x");
        ReflectionTestUtils.setField(user, "id", id);
        return user;
    }
}
