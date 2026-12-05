package de.ausgabenrechner.auth;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * @param secret   Schlüssel zum Signieren der Tokens (HS256, mindestens 32 Bytes)
 * @param validity Gültigkeitsdauer eines Tokens
 */
@ConfigurationProperties("app.jwt")
public record JwtProperties(String secret, Duration validity) {

    public JwtProperties {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("app.jwt.secret (JWT_SECRET) muss mindestens 32 Bytes lang sein");
        }
        if (validity == null || validity.isNegative() || validity.isZero()) {
            throw new IllegalStateException("app.jwt.validity muss positiv sein");
        }
    }

    SecretKey secretKey() {
        return new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    }
}
