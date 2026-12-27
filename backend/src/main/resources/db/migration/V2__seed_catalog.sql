INSERT INTO categories (name, created_at, updated_at) VALUES
    ('Electronics', NOW(), NOW()),
    ('Books', NOW(), NOW()),
    ('Home', NOW(), NOW()),
    ('Software', NOW(), NOW());

INSERT INTO products (dtype, name, description, price, stock, category_id, weight_kg, license_type, created_at, updated_at)
SELECT p.dtype, p.name, p.description, p.price, p.stock, c.id, p.weight_kg, p.license_type, NOW(), NOW()
FROM (VALUES
    ('PHYSICAL', 'Wireless Headphones', 'Over-ear Bluetooth headphones with noise cancelling and 30 hours of battery.', 129.90, 25, 'Electronics', 0.280, NULL),
    ('PHYSICAL', 'Mechanical Keyboard', 'Tenkeyless keyboard with hot-swappable switches.', 89.50, 40, 'Electronics', 0.950, NULL),
    ('PHYSICAL', 'USB-C Hub', '7-in-1 hub with HDMI, Ethernet and SD card reader.', 39.99, 60, 'Electronics', 0.120, NULL),
    ('PHYSICAL', '27" Monitor', 'QHD IPS monitor with a height-adjustable stand.', 299.00, 10, 'Electronics', 6.200, NULL),
    ('PHYSICAL', 'Clean Code', 'A handbook of agile software craftsmanship.', 34.00, 30, 'Books', 0.650, NULL),
    ('PHYSICAL', 'Designing Data-Intensive Applications', 'The big ideas behind reliable, scalable systems.', 45.00, 18, 'Books', 0.900, NULL),
    ('PHYSICAL', 'Ceramic Coffee Mug', '350 ml mug, dishwasher safe.', 12.50, 100, 'Home', 0.350, NULL),
    ('PHYSICAL', 'Desk Lamp', 'LED desk lamp with three color temperatures.', 27.90, 35, 'Home', 1.100, NULL),
    ('DIGITAL', 'Clean Code (eBook)', 'EPUB and PDF edition.', 19.99, 9999, 'Books', NULL, 'PERSONAL'),
    ('DIGITAL', 'IDE Ultimate - 1 year', 'One-year subscription license for a professional IDE.', 199.00, 500, 'Software', NULL, 'SUBSCRIPTION'),
    ('DIGITAL', 'Photo Editor Pro', 'Perpetual license for one computer.', 79.00, 500, 'Software', NULL, 'PERPETUAL'),
    ('DIGITAL', 'Password Manager Family', 'Family plan for up to six people, one year.', 59.90, 500, 'Software', NULL, 'SUBSCRIPTION')
) AS p(dtype, name, description, price, stock, category, weight_kg, license_type)
JOIN categories c ON c.name = p.category;
