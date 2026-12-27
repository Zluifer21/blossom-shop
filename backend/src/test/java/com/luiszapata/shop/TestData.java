package com.luiszapata.shop;

import com.luiszapata.shop.product.Category;
import com.luiszapata.shop.product.DigitalProduct;
import com.luiszapata.shop.product.PhysicalProduct;
import com.luiszapata.shop.user.Role;
import com.luiszapata.shop.user.User;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;

/** Small builders for unit tests. Ids are set by hand because there is no database here. */
public final class TestData {

    private TestData() {
    }

    public static User user(long id, Role role) {
        User user = new User("user" + id + "@test.dev", "{bcrypt}hash", "User " + id, role);
        ReflectionTestUtils.setField(user, "id", id);
        return user;
    }

    public static Category category(long id, String name) {
        Category category = new Category(name);
        ReflectionTestUtils.setField(category, "id", id);
        return category;
    }

    public static PhysicalProduct physical(long id, String name, String price, int stock) {
        PhysicalProduct product = new PhysicalProduct(name, "desc", new BigDecimal(price), stock,
                category(1, "Electronics"), new BigDecimal("0.500"));
        ReflectionTestUtils.setField(product, "id", id);
        return product;
    }

    public static DigitalProduct digital(long id, String name, String price, int stock) {
        DigitalProduct product = new DigitalProduct(name, "desc", new BigDecimal(price), stock,
                category(2, "Software"), "PERSONAL");
        ReflectionTestUtils.setField(product, "id", id);
        return product;
    }
}
