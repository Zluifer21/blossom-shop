package com.luiszapata.shop.auth;

import com.luiszapata.shop.auth.dto.AuthResponse;
import com.luiszapata.shop.auth.dto.LoginRequest;
import com.luiszapata.shop.auth.dto.PasswordLimits;
import com.luiszapata.shop.auth.dto.RegisterRequest;
import com.luiszapata.shop.auth.dto.UserResponse;
import com.luiszapata.shop.common.ConflictException;
import com.luiszapata.shop.common.InvalidCredentialsException;
import com.luiszapata.shop.common.SessionExpiredException;
import com.luiszapata.shop.security.TokenService;
import com.luiszapata.shop.user.Role;
import com.luiszapata.shop.user.User;
import com.luiszapata.shop.user.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.Optional;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;

    private final LoginAttemptLimiter attempts;
    private volatile String dummyHash;

    public AuthService(UserRepository users, PasswordEncoder passwordEncoder, TokenService tokenService,
                       LoginAttemptLimiter attempts) {
        this.attempts = attempts;
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.tokenService = tokenService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = normalize(request.email());
        if (users.existsByEmailIgnoreCase(email)) {
            throw emailTaken();
        }
        // Self-registration always creates a regular user. Roles never come from the request.
        try {
            User user = users.save(new User(email, passwordEncoder.encode(request.password()),
                    request.fullName().trim(), Role.USER));
            return authResponse(user);
        } catch (DataIntegrityViolationException ex) {
            // Two registrations with the same email at once: the unique constraint decides.
            throw emailTaken();
        }
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request, String clientAddress) {
        String email = normalize(request.email());
        String key = email + "|" + clientAddress;
        attempts.acquire(key);

        Optional<User> found = users.findByEmailIgnoreCase(email);
        // An unknown email still pays for a hash comparison, so response time doesn't reveal which accounts exist.
        String hash = found.map(User::getPasswordHash).orElseGet(this::dummyHash);
        boolean matches = PasswordLimits.fits(request.password())
                && passwordEncoder.matches(request.password(), hash);
        // Same error for unknown email and wrong password.
        User user = found.filter(ignored -> matches).orElseThrow(InvalidCredentialsException::new);
        attempts.reset(key);
        return authResponse(user);
    }

    /** A new access token for someone whose refresh token was accepted, with their role as it is now. */
    @Transactional(readOnly = true)
    public AuthResponse renew(Long userId) {
        return users.findById(userId).map(this::authResponse).orElseThrow(SessionExpiredException::new);
    }

    private String dummyHash() {
        if (dummyHash == null) {
            dummyHash = passwordEncoder.encode("no-such-account");
        }
        return dummyHash;
    }

    private static ConflictException emailTaken() {
        return new ConflictException("EMAIL_TAKEN", "An account with this email already exists");
    }

    private AuthResponse authResponse(User user) {
        TokenService.IssuedToken token = tokenService.issue(user);
        return new AuthResponse(token.value(), "Bearer", token.expiresAt(), UserResponse.from(user));
    }

    private static String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
