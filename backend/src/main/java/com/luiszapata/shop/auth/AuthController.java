package com.luiszapata.shop.auth;

import com.luiszapata.shop.auth.dto.AuthResponse;
import com.luiszapata.shop.auth.dto.LoginRequest;
import com.luiszapata.shop.auth.dto.RegisterRequest;
import com.luiszapata.shop.common.SessionExpiredException;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Auth", description = "Registration and login")
public class AuthController {

    private final AuthService authService;
    private final RefreshTokenService refreshTokens;
    private final SessionCookie cookie;

    public AuthController(AuthService authService, RefreshTokenService refreshTokens, SessionCookie cookie) {
        this.authService = authService;
        this.refreshTokens = refreshTokens;
        this.cookie = cookie;
    }

    @PostMapping("/register")
    @Operation(summary = "Create an account: returns an access token and sets the refresh cookie")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        AuthResponse response = authService.register(request);
        return withCookie(HttpStatus.CREATED, response, refreshTokens.start(response.user().id()));
    }

    @PostMapping("/login")
    @Operation(summary = "Log in: returns an access token and sets the refresh cookie")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        AuthResponse response = authService.login(request, http.getRemoteAddr());
        return withCookie(HttpStatus.OK, response, refreshTokens.start(response.user().id()));
    }

    @PostMapping("/refresh")
    @Operation(summary = "Exchange the refresh cookie for a new access token and a new cookie")
    public ResponseEntity<AuthResponse> refresh(
            @CookieValue(name = SessionCookie.NAME, required = false) String token) {
        if (token == null) {
            throw new SessionExpiredException();
        }
        RefreshTokenService.Rotation rotation = refreshTokens.rotate(token);
        return withCookie(HttpStatus.OK, authService.renew(rotation.userId()), rotation.token());
    }

    @PostMapping("/logout")
    @Operation(summary = "Revoke the refresh token and clear the cookie")
    public ResponseEntity<Void> logout(@CookieValue(name = SessionCookie.NAME, required = false) String token) {
        if (token != null) {
            refreshTokens.end(token);
        }
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cookie.cleared()).build();
    }

    private ResponseEntity<AuthResponse> withCookie(HttpStatus status, AuthResponse body, String refreshToken) {
        return ResponseEntity.status(status)
                .header(HttpHeaders.SET_COOKIE, cookie.holding(refreshToken))
                .body(body);
    }
}
