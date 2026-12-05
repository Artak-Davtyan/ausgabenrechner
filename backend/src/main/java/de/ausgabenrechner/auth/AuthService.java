package de.ausgabenrechner.auth;

import de.ausgabenrechner.category.CategoryService;
import de.ausgabenrechner.common.BadRequestException;
import de.ausgabenrechner.common.ConflictException;
import de.ausgabenrechner.common.InvalidCredentialsException;
import de.ausgabenrechner.common.NotFoundException;
import de.ausgabenrechner.user.CurrentUser;
import de.ausgabenrechner.user.User;
import de.ausgabenrechner.user.UserRepository;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    /** BCrypt verarbeitet höchstens 72 Bytes. */
    private static final int MAX_PASSWORD_BYTES = 72;

    private final UserRepository userRepository;
    private final CategoryService categoryService;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;
    private final CurrentUser currentUser;
    private final String dummyHash;

    public AuthService(UserRepository userRepository,
                       CategoryService categoryService,
                       PasswordEncoder passwordEncoder,
                       TokenService tokenService,
                       CurrentUser currentUser) {
        this.userRepository = userRepository;
        this.categoryService = categoryService;
        this.passwordEncoder = passwordEncoder;
        this.tokenService = tokenService;
        this.currentUser = currentUser;
        // Wird bei unbekannter E-Mail geprüft, damit der Login gleich lange dauert
        // und sich nicht erkennen lässt, ob ein Konto existiert.
        this.dummyHash = passwordEncoder.encode("platzhalter-passwort");
    }

    @Transactional
    public TokenResponse register(RegisterRequest request) {
        String email = normalize(request.email());
        if (request.password().getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES) {
            throw new BadRequestException("Passwort ist zu lang");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("E-Mail ist bereits registriert");
        }
        User user;
        try {
            user = userRepository.saveAndFlush(new User(email, passwordEncoder.encode(request.password())));
        } catch (DataIntegrityViolationException e) {
            throw new ConflictException("E-Mail ist bereits registriert");
        }
        categoryService.createDefaultCategories(user.getId());
        return tokenService.issue(user);
    }

    @Transactional(readOnly = true)
    public TokenResponse login(LoginRequest request) {
        User user = userRepository.findByEmailIgnoreCase(normalize(request.email())).orElse(null);
        if (user == null) {
            passwordEncoder.matches(request.password(), dummyHash);
            throw new InvalidCredentialsException();
        }
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new InvalidCredentialsException();
        }
        return tokenService.issue(user);
    }

    @Transactional(readOnly = true)
    public MeResponse me() {
        User user = userRepository.findById(currentUser.id())
                .orElseThrow(() -> new NotFoundException("Nutzer nicht gefunden"));
        return new MeResponse(user.getId(), user.getEmail());
    }

    private static String normalize(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }
}
