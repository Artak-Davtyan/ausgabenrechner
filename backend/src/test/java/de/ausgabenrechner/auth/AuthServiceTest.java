package de.ausgabenrechner.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import de.ausgabenrechner.category.CategoryService;
import de.ausgabenrechner.common.BadRequestException;
import de.ausgabenrechner.common.ConflictException;
import de.ausgabenrechner.common.InvalidCredentialsException;
import de.ausgabenrechner.user.CurrentUser;
import de.ausgabenrechner.user.User;
import de.ausgabenrechner.user.UserRepository;
import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private CategoryService categoryService;

    @Mock
    private TokenService tokenService;

    @Mock
    private CurrentUser currentUser;

    private final PasswordEncoder passwordEncoder = PasswordEncoderFactories.createDelegatingPasswordEncoder();
    private final TokenResponse token = new TokenResponse("token", "Bearer", Instant.now());

    private AuthService service;

    @BeforeEach
    void setUp() {
        service = new AuthService(userRepository, categoryService, passwordEncoder, tokenService, currentUser);
        when(tokenService.issue(any())).thenReturn(token);
    }

    @Test
    void registrierungSpeichertGehashtesPasswortUndLegtKategorienAn() {
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(inv -> {
            User user = inv.getArgument(0);
            ReflectionTestUtils.setField(user, "id", 5L);
            return user;
        });

        TokenResponse response = service.register(new RegisterRequest("  Anna@Example.com ", "geheim123"));

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).saveAndFlush(captor.capture());
        User saved = captor.getValue();
        assertThat(saved.getEmail()).isEqualTo("anna@example.com");
        assertThat(saved.getPasswordHash()).startsWith("{bcrypt}").doesNotContain("geheim123");
        assertThat(passwordEncoder.matches("geheim123", saved.getPasswordHash())).isTrue();
        verify(categoryService).createDefaultCategories(5L);
        assertThat(response).isEqualTo(token);
    }

    @Test
    void vorhandeneEmailErgibtKonflikt() {
        when(userRepository.existsByEmailIgnoreCase("anna@example.com")).thenReturn(true);

        assertThatThrownBy(() -> service.register(new RegisterRequest("anna@example.com", "geheim123")))
                .isInstanceOf(ConflictException.class);
        verify(userRepository, never()).saveAndFlush(any());
    }

    @Test
    void passwortUeber72BytesWirdAbgelehnt() {
        String passwort = "ä".repeat(40); // 40 Zeichen, aber 80 Bytes

        assertThatThrownBy(() -> service.register(new RegisterRequest("anna@example.com", passwort)))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void loginMitRichtigemPasswortLiefertToken() {
        User user = new User("anna@example.com", passwordEncoder.encode("geheim123"));
        when(userRepository.findByEmailIgnoreCase("anna@example.com")).thenReturn(Optional.of(user));

        assertThat(service.login(new LoginRequest("Anna@example.com", "geheim123"))).isEqualTo(token);
    }

    @Test
    void loginMitFalschemPasswortWirdAbgelehnt() {
        User user = new User("anna@example.com", passwordEncoder.encode("geheim123"));
        when(userRepository.findByEmailIgnoreCase("anna@example.com")).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> service.login(new LoginRequest("anna@example.com", "falsch!!")))
                .isInstanceOf(InvalidCredentialsException.class);
        verify(tokenService, never()).issue(any());
    }

    @Test
    void loginMitUnbekannterEmailWirdAbgelehnt() {
        when(userRepository.findByEmailIgnoreCase(anyString())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.login(new LoginRequest("niemand@example.com", "geheim123")))
                .isInstanceOf(InvalidCredentialsException.class);
    }
}
