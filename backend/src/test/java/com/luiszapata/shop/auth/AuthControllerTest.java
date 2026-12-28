package com.luiszapata.shop.auth;

import com.luiszapata.shop.auth.dto.AuthResponse;
import com.luiszapata.shop.auth.dto.UserResponse;
import com.luiszapata.shop.common.ConflictException;
import com.luiszapata.shop.common.InvalidCredentialsException;
import com.luiszapata.shop.config.JwtConfig;
import com.luiszapata.shop.config.SecurityConfig;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AuthController.class)
@Import({SecurityConfig.class, JwtConfig.class, SessionCookie.class})
class AuthControllerTest {

    @Autowired
    MockMvc mvc;

    @MockitoBean
    AuthService authService;

    @MockitoBean
    RefreshTokenService refreshTokens;

    private static final AuthResponse RESPONSE = new AuthResponse("jwt-token", "Bearer", Instant.parse("2026-12-28T14:00:00Z"),
            new UserResponse(1L, "ana@test.dev", "Ana", "USER"));

    @Test
    void register_returns201WithToken() throws Exception {
        when(authService.register(any())).thenReturn(RESPONSE);

        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"ana@test.dev","password":"secret123","fullName":"Ana"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").value("jwt-token"))
                .andExpect(jsonPath("$.user.email").value("ana@test.dev"));
    }

    @Test
    void register_withInvalidFields_returns400WithFieldErrors() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"not-an-email","password":"short","fullName":""}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title").value("Validation failed"))
                .andExpect(jsonPath("$.errors.email").exists())
                .andExpect(jsonPath("$.errors.password").exists())
                .andExpect(jsonPath("$.errors.fullName").exists());
    }

    @Test
    void register_withTakenEmail_returns409() throws Exception {
        when(authService.register(any())).thenThrow(new ConflictException("EMAIL_TAKEN", "An account with this email already exists"));

        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"ana@test.dev","password":"secret123","fullName":"Ana"}
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_TAKEN"));
    }

    @Test
    void login_returnsToken() throws Exception {
        when(authService.login(any(), any())).thenReturn(RESPONSE);

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"ana@test.dev","password":"secret123"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tokenType").value("Bearer"));
    }

    @Test
    void login_setsAnHttpOnlySecureStrictCookie() throws Exception {
        when(authService.login(any(), any())).thenReturn(RESPONSE);
        when(refreshTokens.start(1L)).thenReturn("refresh-1");

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"ana@test.dev","password":"secret123"}
                                """))
                .andExpect(cookie().value("shop_refresh", "refresh-1"))
                .andExpect(cookie().httpOnly("shop_refresh", true))
                .andExpect(cookie().secure("shop_refresh", true))
                .andExpect(cookie().sameSite("shop_refresh", "Strict"))
                .andExpect(cookie().path("shop_refresh", "/api/auth"));
    }

    @Test
    void refresh_rotatesTheCookieEvenWithAnExpiredAccessTokenAttached() throws Exception {
        when(refreshTokens.rotate("refresh-1")).thenReturn(new RefreshTokenService.Rotation(1L, "refresh-2"));
        when(authService.renew(1L)).thenReturn(RESPONSE);

        mvc.perform(post("/api/auth/refresh").cookie(new Cookie("shop_refresh", "refresh-1"))
                        .header("Authorization", "Bearer expired"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("jwt-token"))
                .andExpect(cookie().value("shop_refresh", "refresh-2"));
    }

    @Test
    void refresh_withoutACookie_returns401() throws Exception {
        mvc.perform(post("/api/auth/refresh")).andExpect(status().isUnauthorized());
    }

    @Test
    void logout_revokesTheTokenAndClearsTheCookie() throws Exception {
        mvc.perform(post("/api/auth/logout").cookie(new Cookie("shop_refresh", "refresh-1")))
                .andExpect(status().isNoContent())
                .andExpect(cookie().maxAge("shop_refresh", 0));
        verify(refreshTokens).end("refresh-1");
    }

    @Test
    void login_withBadCredentials_returns401() throws Exception {
        when(authService.login(any(), any())).thenThrow(new InvalidCredentialsException());

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"ana@test.dev","password":"wrong-pass"}
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Invalid email or password"));
    }

    @Test
    void login_withMalformedJson_returns400() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("{not json"))
                .andExpect(status().isBadRequest());
    }
}
