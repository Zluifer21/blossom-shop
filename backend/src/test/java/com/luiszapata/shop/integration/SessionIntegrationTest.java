package com.luiszapata.shop.integration;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Login, refresh and logout against the real database. */
class SessionIntegrationTest extends AbstractIntegrationTest {

    @Autowired
    MockMvc mvc;

    @Test
    void theRefreshCookieRotatesAndStopsWorkingAfterLogout() throws Exception {
        Cookie first = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"user@shop.dev","password":"User1234!"}
                                """))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie("shop_refresh");

        Cookie second = mvc.perform(post("/api/auth/refresh").cookie(first))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value("user@shop.dev"))
                .andReturn().getResponse().getCookie("shop_refresh");
        assertThat(second.getValue()).isNotEqualTo(first.getValue());

        mvc.perform(post("/api/auth/logout").cookie(second)).andExpect(status().isNoContent());

        mvc.perform(post("/api/auth/refresh").cookie(second)).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/refresh").cookie(first)).andExpect(status().isUnauthorized());
    }
}
