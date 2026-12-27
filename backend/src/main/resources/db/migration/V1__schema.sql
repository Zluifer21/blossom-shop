CREATE TABLE users (
    id            BIGSERIAL PRIMARY KEY,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    full_name     VARCHAR(120) NOT NULL,
    role          VARCHAR(20)  NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL,
    updated_at    TIMESTAMPTZ  NOT NULL,
    CONSTRAINT chk_users_role CHECK (role IN ('USER', 'ADMIN'))
);

CREATE TABLE categories (
    id         BIGSERIAL PRIMARY KEY,
    name       VARCHAR(80) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

-- Single table for the Product hierarchy (PhysicalProduct, DigitalProduct).
CREATE TABLE products (
    id           BIGSERIAL PRIMARY KEY,
    dtype        VARCHAR(20)    NOT NULL,
    name         VARCHAR(150)   NOT NULL,
    description  VARCHAR(2000),
    price        NUMERIC(12, 2) NOT NULL,
    stock        INTEGER        NOT NULL,
    category_id  BIGINT         NOT NULL REFERENCES categories (id),
    weight_kg    NUMERIC(8, 3),
    license_type VARCHAR(40),
    version      BIGINT         NOT NULL DEFAULT 0,
    created_at   TIMESTAMPTZ    NOT NULL,
    updated_at   TIMESTAMPTZ    NOT NULL,
    CONSTRAINT chk_products_dtype CHECK (dtype IN ('PHYSICAL', 'DIGITAL')),
    CONSTRAINT chk_products_price CHECK (price >= 0),
    CONSTRAINT chk_products_stock CHECK (stock >= 0),
    -- Subclass columns can't be NOT NULL in a single table, so the rule depends on the discriminator.
    CONSTRAINT chk_products_physical_weight CHECK (dtype <> 'PHYSICAL' OR weight_kg IS NOT NULL),
    CONSTRAINT chk_products_digital_license CHECK (dtype <> 'DIGITAL' OR license_type IS NOT NULL)
);

CREATE INDEX idx_products_category ON products (category_id);
CREATE INDEX idx_products_name_lower ON products (LOWER(name));
CREATE INDEX idx_products_price ON products (price);

CREATE TABLE orders (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT         NOT NULL REFERENCES users (id),
    status     VARCHAR(20)    NOT NULL,
    total      NUMERIC(14, 2) NOT NULL,
    created_at TIMESTAMPTZ    NOT NULL,
    updated_at TIMESTAMPTZ    NOT NULL,
    CONSTRAINT chk_orders_total CHECK (total >= 0)
);

CREATE INDEX idx_orders_user_created ON orders (user_id, created_at DESC);

CREATE TABLE order_items (
    id         BIGSERIAL PRIMARY KEY,
    order_id   BIGINT         NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    product_id BIGINT         NOT NULL REFERENCES products (id),
    quantity   INTEGER        NOT NULL,
    unit_price NUMERIC(12, 2) NOT NULL,
    CONSTRAINT chk_order_items_quantity CHECK (quantity > 0)
);

CREATE INDEX idx_order_items_order ON order_items (order_id);
