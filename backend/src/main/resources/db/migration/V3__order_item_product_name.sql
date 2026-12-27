ALTER TABLE order_items ADD COLUMN product_name VARCHAR(150);

UPDATE order_items SET product_name = p.name FROM products p WHERE p.id = order_items.product_id;

ALTER TABLE order_items ALTER COLUMN product_name SET NOT NULL;

CREATE INDEX idx_order_items_product ON order_items (product_id);
