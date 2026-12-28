package com.luiszapata.shop.product;

import com.luiszapata.shop.common.BaseEntity;
import com.luiszapata.shop.common.ConflictException;
import jakarta.persistence.Column;
import jakarta.persistence.DiscriminatorColumn;
import jakarta.persistence.DiscriminatorType;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Inheritance;
import jakarta.persistence.InheritanceType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import java.math.BigDecimal;

/**
 * Root of the product hierarchy. SINGLE_TABLE keeps reads and polymorphic queries on one table;
 * the subclass columns are guarded by CHECK constraints in the migration.
 */
@Entity
@Table(name = "products")
@Inheritance(strategy = InheritanceType.SINGLE_TABLE)
@DiscriminatorColumn(name = "dtype", discriminatorType = DiscriminatorType.STRING, length = 20)
public abstract class Product extends BaseEntity {

    @Column(nullable = false)
    private String name;

    @Column(length = 2000)
    private String description;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price;

    @Column(nullable = false)
    private int stock;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    /** Null until a photo is uploaded; the address changes with every upload. */
    @Column(name = "image_url", length = 500)
    private String imageUrl;

    /** Optimistic locking, so two orders can't both take the last unit. */
    @Version
    private long version;

    protected Product() {
    }

    protected Product(String name, String description, BigDecimal price, int stock, Category category) {
        update(name, description, price, stock, category);
    }

    public abstract ProductType getType();

    public final void update(String name, String description, BigDecimal price, int stock, Category category) {
        this.name = name;
        this.description = description;
        this.price = price;
        this.stock = stock;
        this.category = category;
    }

    public void decreaseStock(int quantity) {
        if (quantity > stock) {
            throw new ConflictException("INSUFFICIENT_STOCK",
                    "Not enough stock for '" + name + "': " + stock + " left, " + quantity + " requested");
        }
        stock -= quantity;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public int getStock() {
        return stock;
    }

    public Category getCategory() {
        return category;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public long getVersion() {
        return version;
    }
}
