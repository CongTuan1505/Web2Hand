CREATE DATABASE IF NOT EXISTS techsecond CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE techsecond;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100),
    phone VARCHAR(20),
    address TEXT,
    avatar VARCHAR(255),
    role ENUM('admin','user') DEFAULT 'user',
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    icon VARCHAR(60) DEFAULT 'fas fa-box',
    sort_order INT DEFAULT 0,
    is_active TINYINT(1) DEFAULT 1
);

CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    description TEXT,
    price DECIMAL(15,0) NOT NULL,
    original_price DECIMAL(15,0),
    category_id INT,
    brand VARCHAR(100),
    model_name VARCHAR(100),
    condition_grade ENUM('like_new','good','fair','acceptable') DEFAULT 'good',
    stock INT DEFAULT 1,
    images JSON,
    specs JSON,
    is_active TINYINT(1) DEFAULT 1,
    is_featured TINYINT(1) DEFAULT 0,
    views INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

CREATE TABLE orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_code VARCHAR(20) UNIQUE NOT NULL,
    user_id INT,
    total_amount DECIMAL(15,0) NOT NULL,
    status ENUM('pending','confirmed','shipping','delivered','cancelled','returned') DEFAULT 'pending',
    payment_method ENUM('cod','bank_transfer','momo') DEFAULT 'cod',
    shipping_name VARCHAR(100) NOT NULL,
    shipping_phone VARCHAR(20) NOT NULL,
    shipping_address TEXT NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT,
    product_name VARCHAR(255) NOT NULL,
    product_image VARCHAR(255),
    price DECIMAL(15,0) NOT NULL,
    quantity INT DEFAULT 1,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);

CREATE TABLE cart (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT DEFAULT 1,
    UNIQUE KEY uq_cart(user_id, product_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE sell_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    product_name VARCHAR(255) NOT NULL,
    brand VARCHAR(100),
    model_name VARCHAR(100),
    condition_desc TEXT,
    expected_price DECIMAL(15,0),
    contact_name VARCHAR(100) NOT NULL,
    contact_phone VARCHAR(20) NOT NULL,
    contact_email VARCHAR(100),
    images JSON,
    bank_name VARCHAR(100),
    bank_account_number VARCHAR(50),
    bank_account_holder VARCHAR(100),
    status ENUM('pending','reviewing','approved','rejected','paid') DEFAULT 'pending',
    admin_note TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Seed data
INSERT INTO users (username, email, password_hash, full_name, role) VALUES
('admin', 'admin@techsecond.vn', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8a7sCrENrNKnFMdJN.6', 'Quản trị viên', 'admin');
-- password: Admin@123

INSERT INTO categories (name, slug, icon, sort_order) VALUES
('Phones', 'dien-thoai', 'fas fa-mobile-alt', 1),
('Laptops', 'laptop', 'fas fa-laptop', 2),
('Tablets', 'may-tinh-bang', 'fas fa-tablet-alt', 3),
('Smartwatches', 'dong-ho-thong-minh', 'fas fa-clock', 4),
('Headphones', 'tai-nghe', 'fas fa-headphones', 5),
('Cameras', 'may-anh', 'fas fa-camera', 6),
('Accessories', 'phu-kien', 'fas fa-plug', 7),
('Gaming', 'gaming', 'fas fa-gamepad', 8);

INSERT INTO products (name, slug, description, price, original_price, category_id, brand, model_name, condition_grade, stock, images, is_featured) VALUES
('iPhone 14 Pro Max 256GB Deep Purple', 'iphone-14-pro-max-256gb', 'Máy đẹp 97%, pin 89%, đầy đủ hộp phụ kiện. Bảo hành cửa hàng 3 tháng.', 22500000, 28000000, 1, 'Apple', 'iPhone 14 Pro Max', 'like_new', 2, '["uploads/iphone14pm.jpg"]', 1),
('Samsung Galaxy S23 Ultra 512GB', 'samsung-galaxy-s23-ultra-512gb', 'Máy đẹp 98%, còn bảo hành hãng 6 tháng.', 18500000, 22000000, 1, 'Samsung', 'Galaxy S23 Ultra', 'like_new', 1, '["uploads/s23ultra.jpg"]', 1),
('MacBook Pro M2 2022 13 inch', 'macbook-pro-m2-2022', 'RAM 8GB SSD 256GB, còn bảo hành Apple 8 tháng.', 28000000, 35000000, 2, 'Apple', 'MacBook Pro M2', 'like_new', 1, '["uploads/macbookm2.jpg"]', 1),
('iPad Pro M2 12.9 inch 256GB WiFi', 'ipad-pro-m2-12-9-256gb', 'Kèm Apple Pencil 2 và Smart Keyboard.', 21000000, 27000000, 3, 'Apple', 'iPad Pro M2', 'good', 1, '["uploads/ipadpro.jpg"]', 0),
('Apple Watch Series 8 45mm GPS', 'apple-watch-series-8-45mm', 'Dây Sport Loop màu xanh, pin tốt.', 7500000, 9500000, 4, 'Apple', 'Watch Series 8', 'like_new', 3, '["uploads/watch8.jpg"]', 0),
('AirPods Pro Gen 2 MagSafe', 'airpods-pro-gen-2', 'Chống ồn ANC xuất sắc, máy đẹp 98%.', 5200000, 6500000, 5, 'Apple', 'AirPods Pro 2', 'like_new', 2, '["uploads/airpodspro2.jpg"]', 1),
('Sony WH-1000XM5', 'sony-wh-1000xm5', 'Chống ồn tốt nhất phân khúc, pin 30h.', 6800000, 8500000, 5, 'Sony', 'WH-1000XM5', 'good', 2, '["uploads/sonyxm5.jpg"]', 0),
('Dell XPS 15 2022 i7 RTX 3050', 'dell-xps-15-2022', 'Core i7-12700H, RAM 16GB, SSD 512GB, RTX 3050 Ti, màn 4K OLED.', 32000000, 42000000, 2, 'Dell', 'XPS 15 9520', 'good', 1, '["uploads/dellxps15.jpg"]', 0);
