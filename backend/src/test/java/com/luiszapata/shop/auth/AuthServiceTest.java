package com.luiszapata.shop.auth;

import com.luiszapata.shop.TestData;
import com.luiszapata.shop.auth.dto.AuthResponse;
import com.luiszapata.shop.auth.dto.LoginRequest;
import com.luiszapata.shop.auth.dto.RegisterRequest;
import com.luiszapata.shop.common.ConflictException;
import com.luiszapata.shop.common.InvalidCredentialsException;
import com.luiszapata.shop.security.TokenService;
import com.luiszapata.shop.user.Role;
import com.luiszapata.shop.user.User;
import com.luiszapata.shop.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    UserRepository users;
    @Mock
    PasswordEncoder passwordEncoder;
    @Mock
    TokenService tokenService;
    @Mock
    LoginAttemptLimiter attempts;
    @InjectMocks
    AuthService authService;

    @Test
    void register_createsRegularUserWithHashedPasswordAndLowercasedEmail() {
        when(users.existsByEmailIgnoreCase("ana@test.dev")).thenReturn(false);
        when(passwordEncoder.encode("secret123")).thenReturn("{bcrypt}hashed");
        when(users.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            ReflectionTestUtils.setField(saved, "id", 10L);
            return saved;
        });
        when(tokenService.issue(any())).thenReturn(new TokenService.IssuedToken("jwt", Instant.EPOCH));

        AuthResponse response = authService.register(new RegisterRequest(" Ana@Test.dev ", "secret123", " Ana "));

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(users).save(captor.capture());
        User saved = captor.getValue();
        assertThat(saved.getEmail()).isEqualTo("ana@test.dev");
        assertThat(saved.getPasswordHash()).isEqualTo("{bcrypt}hashed");
        assertThat(saved.getFullName()).isEqualTo("Ana");
        assertThat(saved.getRole()).isEqualTo(Role.USER);
        assertThat(response.token()).isEqualTo("jwt");
        assertThat(response.tokenType()).isEqualTo("Bearer");
        assertThat(response.user().id()).isEqualTo(10L);
        assertThat(response.user().role()).isEqualTo("USER");
    }

    @Test
    void register_whenEmailIsTaken_throwsConflict() {
        when(users.existsByEmailIgnoreCase("ana@test.dev")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(new RegisterRequest("ana@test.dev", "secret123", "Ana")))
                .isInstanceOf(ConflictException.class)
                .extracting("code").isEqualTo("EMAIL_TAKEN");
        verify(users, never()).save(any());
    }

    @Test
    void login_withRightPassword_returnsToken() {
        User user = TestData.user(5, Role.ADMIN);
        when(users.findByEmailIgnoreCase("user5@test.dev")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("secret123", user.getPasswordHash())).thenReturn(true);
        when(tokenService.issue(user)).thenReturn(new TokenService.IssuedToken("jwt", Instant.EPOCH));

        AuthResponse response = authService.login(new LoginRequest("USER5@test.dev", "secret123"), "127.0.0.1");

        assertThat(response.token()).isEqualTo("jwt");
        assertThat(response.user().role()).isEqualTo("ADMIN");
    }

    @Test
    void login_withWrongPassword_throwsInvalidCredentials() {
        User user = TestData.user(5, Role.USER);
        when(users.findByEmailIgnoreCase("user5@test.dev")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong", user.getPasswordHash())).thenReturn(false);

        assertThatThrownBy(() -> authService.login(new LoginRequest("user5@test.dev", "wrong"), "127.0.0.1"))
                .isInstanceOf(InvalidCredentialsException.class)
                .hasMessage("Invalid email or password");
    }

    @Test
    void login_withUnknownEmail_throwsTheSameError() {
        when(users.findByEmailIgnoreCase("nobody@test.dev")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.login(new LoginRequest("nobody@test.dev", "secret123"), "127.0.0.1"))
                .isInstanceOf(InvalidCredentialsException.class)
                .hasMessage("Invalid email or password");
    }

    @Test
    void login_withUnknownEmail_stillComparesAHash() {
        when(users.findByEmailIgnoreCase("nobody@test.dev")).thenReturn(Optional.empty());
        when(passwordEncoder.encode("no-such-account")).thenReturn("{bcrypt}dummy");

        assertThatThrownBy(() -> authService.login(new LoginRequest("nobody@test.dev", "secret123"), "127.0.0.1"))
                .isInstanceOf(InvalidCredentialsException.class);
        verify(passwordEncoder).matches("secret123", "{bcrypt}dummy");
    }
}
