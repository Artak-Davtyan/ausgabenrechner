package de.ausgabenrechner.auth;

import java.time.Instant;

public record TokenResponse(String token, String tokenType, Instant expiresAt) {
}
