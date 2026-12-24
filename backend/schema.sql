CREATE TABLE IF NOT EXISTS users(id SERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password TEXT, reset_hash TEXT, reset_expires TIMESTAMPTZ);
CREATE TABLE IF NOT EXISTS products(id SERIAL PRIMARY KEY, name TEXT UNIQUE NOT NULL, description TEXT NOT NULL, price INT NOT NULL, image TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS orders(id SERIAL PRIMARY KEY, user_id INT NOT NULL REFERENCES users(id), items TEXT NOT NULL, total INT NOT NULL, status TEXT NOT NULL DEFAULT 'received', created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS reviews(id SERIAL PRIMARY KEY, name TEXT NOT NULL, rating INT NOT NULL, body TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS messages(id SERIAL PRIMARY KEY, name TEXT, email TEXT, message TEXT, created_at TIMESTAMPTZ DEFAULT now());
INSERT INTO products(name,description,price,image)
SELECT * FROM (VALUES
('Espresso','Strong, aromatic and full-bodied.',450,'espresso'),
('Latte','Rich espresso with velvety steamed milk.',650,'latte'),
('Cold Brew','Smooth, low acidity, served chilled.',700,'coldbrew'),
('Coffee','Rich in aroma and balanced in flavor.',400,'coffee')
) AS seed WHERE NOT EXISTS (SELECT 1 FROM products);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS lines JSONB;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_ref TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS free INT NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS progress TEXT;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS hidden BOOLEAN NOT NULL DEFAULT false;
