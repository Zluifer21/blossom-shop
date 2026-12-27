package com.luiszapata.shop.user;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DemoUsersInitializerTest {

    @Mock
    UserRepository users;
    @Mock
    PasswordEncoder passwordEncoder;

    private final DemoUsersInitializer.SeedProperties seed = new DemoUsersInitializer.SeedProperties(
            true, "Admin@shop.dev", "Admin123!", "user@shop.dev", "User1234!");

    @Test
    void createsBothAccountsWhenMissing() {
        when(users.existsByEmailIgnoreCase(any())).thenReturn(false);
        when(passwordEncoder.encode(any())).thenReturn("{bcrypt}x");

        new DemoUsersInitializer(users, passwordEncoder, seed).run(null);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(users, times(2)).save(captor.capture());
        assertThat(captor.getAllValues()).extracting(User::getRole).containsExactly(Role.ADMIN, Role.USER);
        assertThat(captor.getAllValues().getFirst().getEmail()).isEqualTo("admin@shop.dev");
    }

    @Test
    void skipsAccountsThatAlreadyExist() {
        when(users.existsByEmailIgnoreCase(any())).thenReturn(true);

        new DemoUsersInitializer(users, passwordEncoder, seed).run(null);

        verify(users, times(0)).save(any());
    }
}
