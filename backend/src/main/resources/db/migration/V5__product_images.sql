-- Where the uploaded photo is served from. The file itself lives outside the database.
ALTER TABLE products ADD COLUMN image_url VARCHAR(500);
