package com.luiszapata.shop.product;

import jakarta.persistence.Column;
import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;

import java.math.BigDecimal;

@Entity
@DiscriminatorValue("DIGITAL")
public class DigitalProduct extends Product {

    @Column(name = "license_type", length = 40)
    private String licenseType;

    protected DigitalProduct() {
    }

    public DigitalProduct(String name, String description, BigDecimal price, int stock,
                          Category category, String licenseType) {
        super(name, description, price, stock, category);
        this.licenseType = licenseType;
    }

    @Override
    public ProductType getType() {
        return ProductType.DIGITAL;
    }

    public String getLicenseType() {
        return licenseType;
    }

    public void setLicenseType(String licenseType) {
        this.licenseType = licenseType;
    }
}
