package de.ausgabenrechner.user;

import org.springframework.stereotype.Component;

/**
 * Übergangslösung bis zum Login (Etappe 2): Alle Anfragen gehören dem
 * per Migration angelegten Standardnutzer.
 */
@Component
public class StandardUser implements CurrentUser {

    static final String EMAIL = "standard@ausgabenrechner.local";

    private final UserRepository userRepository;
    private volatile Long cachedId;

    public StandardUser(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public long id() {
        Long id = cachedId;
        if (id == null) {
            id = userRepository.findByEmailIgnoreCase(EMAIL)
                    .orElseThrow(() -> new IllegalStateException("Standardnutzer fehlt in der Datenbank"))
                    .getId();
            cachedId = id;
        }
        return id;
    }
}
