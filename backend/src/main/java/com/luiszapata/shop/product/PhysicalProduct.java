package com.luiszapata.shop.product;

import jakarta.persistence.Column;
import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;

import java.math.BigDecimal;

@Entity
@DiscriminatorValue("PHYSICAL")
public class PhysicalProduct extends Product {

    @Column(name = "weight_kg", precision = 8, scale = 3)
    private BigDecimal weightKg;

    protected PhysicalProduct() {
    }

    public PhysicalProduct(String name, String description, BigDecimal price, int stock,
                           Category category, BigDecimal weightKg) {
        super(name, description, price, stock, category);
        this.weightKg = weightKg;
    }

    @Override
    public ProductType getType() {
        return ProductType.PHYSICAL;
    }

    public BigDecimal getWeightKg() {
        return weightKg;
    }

    public void setWeightKg(BigDecimal weightKg) {
        this.weightKg = weightKg;
    }
}
