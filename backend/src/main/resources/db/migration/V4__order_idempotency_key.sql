ALTER TABLE orders ADD COLUMN idempotency_key VARCHAR(100);

-- Orders without a key stay unrestricted: PostgreSQL treats NULLs as distinct.
ALTER TABLE orders ADD CONSTRAINT uq_orders_user_idempotency_key UNIQUE (user_id, idempotency_key);
