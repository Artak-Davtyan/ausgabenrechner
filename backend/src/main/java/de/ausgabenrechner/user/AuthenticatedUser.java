package de.ausgabenrechner.user;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

/**
 * Liest die Nutzer-ID aus dem Login-Token der aktuellen Anfrage (Claim "sub").
 */
@Component
public class AuthenticatedUser implements CurrentUser {

    @Override
    public long id() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication instanceof JwtAuthenticationToken token) {
            return Long.parseLong(token.getToken().getSubject());
        }
        throw new IllegalStateException("Kein angemeldeter Nutzer");
    }
}
