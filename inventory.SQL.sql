-- ===== DATABASE CREATION =====
CREATE DATABASE IF NOT EXISTS inventory_db;
USE inventory_db;

-- ===== PRODUCTS TABLE =====
CREATE TABLE IF NOT EXISTS products (
    id INT PRIMARY KEY AUTO_INCREMENT,
    sku VARCHAR(50) UNIQUE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100) NOT NULL DEFAULT 'Other',
    quantity INT NOT NULL DEFAULT 0,
    price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    cost DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    low_stock_threshold INT NOT NULL DEFAULT 5,
    barcode VARCHAR(100),
    supplier VARCHAR(255),
    location VARCHAR(100),
    image_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_category (category),
    INDEX idx_name (name),
    INDEX idx_sku (sku),
    INDEX idx_low_stock (low_stock_threshold)
);

-- ===== SALES TABLE =====
CREATE TABLE IF NOT EXISTS sales (
    id INT PRIMARY KEY AUTO_INCREMENT,
    sale_number VARCHAR(50) UNIQUE,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    discount DECIMAL(10, 2) DEFAULT 0.00,
    tax DECIMAL(10, 2) DEFAULT 0.00,
    sale_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    customer_id INT,
    customer_info JSON,
    payment_method ENUM('cash', 'card', 'transfer', 'other') DEFAULT 'cash',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
    INDEX idx_sale_date (sale_date),
    INDEX idx_product_id (product_id),
    INDEX idx_customer_id (customer_id)
);

-- ===== CUSTOMERS TABLE =====
CREATE TABLE IF NOT EXISTS customers (
    id INT PRIMARY KEY AUTO_INCREMENT,
    customer_code VARCHAR(50) UNIQUE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    zip_code VARCHAR(20),
    country VARCHAR(100),
    customer_type ENUM('retail', 'wholesale', 'corporate') DEFAULT 'retail',
    credit_limit DECIMAL(10, 2) DEFAULT 0.00,
    balance DECIMAL(10, 2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_name (name),
    INDEX idx_email (email),
    INDEX idx_customer_type (customer_type)
);

-- ===== SUPPLIERS TABLE =====
CREATE TABLE IF NOT EXISTS suppliers (
    id INT PRIMARY KEY AUTO_INCREMENT,
    supplier_code VARCHAR(50) UNIQUE,
    name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(50),
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    zip_code VARCHAR(20),
    country VARCHAR(100),
    payment_terms VARCHAR(100),
    lead_time_days INT DEFAULT 7,
    rating TINYINT CHECK (rating BETWEEN 1 AND 5),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_name (name),
    INDEX idx_supplier_code (supplier_code)
);

-- ===== PURCHASE ORDERS TABLE =====
CREATE TABLE IF NOT EXISTS purchase_orders (
    id INT PRIMARY KEY AUTO_INCREMENT,
    po_number VARCHAR(50) UNIQUE,
    supplier_id INT NOT NULL,
    order_date DATE NOT NULL,
    expected_delivery DATE,
    status ENUM('pending', 'ordered', 'received', 'cancelled') DEFAULT 'pending',
    total_amount DECIMAL(10, 2) DEFAULT 0.00,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE RESTRICT,
    INDEX idx_po_number (po_number),
    INDEX idx_supplier_id (supplier_id),
    INDEX idx_status (status)
);

-- ===== PURCHASE ORDER ITEMS TABLE =====
CREATE TABLE IF NOT EXISTS purchase_order_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    po_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    unit_cost DECIMAL(10, 2) NOT NULL,
    total_cost DECIMAL(10, 2) NOT NULL,
    received_quantity INT DEFAULT 0,
    notes TEXT,
    FOREIGN KEY (po_id) REFERENCES purchase_orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
    INDEX idx_po_id (po_id),
    INDEX idx_product_id (product_id)
);

-- ===== STOCK ADJUSTMENTS TABLE =====
CREATE TABLE IF NOT EXISTS stock_adjustments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    adjustment_number VARCHAR(50) UNIQUE,
    product_id INT NOT NULL,
    adjustment_type ENUM('add', 'remove', 'correct') NOT NULL,
    quantity_change INT NOT NULL,
    previous_quantity INT NOT NULL,
    new_quantity INT NOT NULL,
    reason VARCHAR(255),
    notes TEXT,
    adjusted_by VARCHAR(100),
    adjustment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
    INDEX idx_product_id (product_id),
    INDEX idx_adjustment_date (adjustment_date)
);

-- ===== CATEGORIES TABLE =====
CREATE TABLE IF NOT EXISTS categories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    parent_id INT DEFAULT NULL,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL,
    INDEX idx_parent_id (parent_id)
);

-- ===== USER ACCOUNTS TABLE =====
CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    role ENUM('admin', 'manager', 'staff', 'viewer') DEFAULT 'staff',
    department VARCHAR(100),
    last_login TIMESTAMP NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_username (username),
    INDEX idx_email (email),
    INDEX idx_role (role)
);

-- ===== AUDIT LOG TABLE =====
CREATE TABLE IF NOT EXISTS audit_log (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    action VARCHAR(100) NOT NULL,
    table_name VARCHAR(100),
    record_id INT,
    old_values JSON,
    new_values JSON,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user_id (user_id),
    INDEX idx_action (action),
    INDEX idx_created_at (created_at)
);

-- ===== VIEWS =====
CREATE VIEW vw_inventory_summary AS
SELECT 
    p.id,
    p.name,
    p.category,
    p.quantity,
    p.price,
    (p.quantity * p.price) as total_value,
    CASE 
        WHEN p.quantity <= p.low_stock_threshold THEN 'LOW STOCK'
        ELSE 'IN STOCK'
    END as stock_status,
    COALESCE(SUM(s.quantity), 0) as total_sold,
    COALESCE(SUM(s.total_amount), 0) as total_revenue
FROM products p
LEFT JOIN sales s ON p.id = s.product_id
GROUP BY p.id, p.name, p.category, p.quantity, p.price, p.low_stock_threshold;

CREATE VIEW vw_daily_sales AS
SELECT 
    DATE(sale_date) as sale_day,
    COUNT(*) as total_transactions,
    SUM(quantity) as total_quantity,
    SUM(total_amount) as total_revenue,
    AVG(total_amount) as average_sale
FROM sales
GROUP BY DATE(sale_date)
ORDER BY sale_day DESC;

CREATE VIEW vw_top_products AS
SELECT 
    p.id,
    p.name,
    p.category,
    SUM(s.quantity) as total_sold,
    SUM(s.total_amount) as total_revenue,
    AVG(s.unit_price) as average_price
FROM products p
JOIN sales s ON p.id = s.product_id
GROUP BY p.id, p.name, p.category
ORDER BY total_revenue DESC;

-- ===== STORED PROCEDURES =====
DELIMITER //

CREATE PROCEDURE sp_record_sale(
    IN p_product_id INT,
    IN p_quantity INT,
    IN p_customer_id INT DEFAULT NULL,
    IN p_payment_method VARCHAR(20) DEFAULT 'cash',
    IN p_notes TEXT DEFAULT NULL
)
BEGIN
    DECLARE v_price DECIMAL(10,2);
    DECLARE v_total DECIMAL(10,2);
    DECLARE v_current_stock INT;
    DECLARE v_sale_number VARCHAR(50);
    
    -- Get product price and current stock
    SELECT price, quantity INTO v_price, v_current_stock
    FROM products WHERE id = p_product_id FOR UPDATE;
    
    -- Check stock availability
    IF v_current_stock < p_quantity THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Insufficient stock';
    END IF;
    
    -- Calculate total
    SET v_total = v_price * p_quantity;
    
    -- Generate sale number
    SET v_sale_number = CONCAT('SALE-', DATE_FORMAT(NOW(), '%Y%m%d-'), LPAD(FLOOR(RAND() * 10000), 4, '0'));
    
    -- Start transaction
    START TRANSACTION;
    
    -- Insert sale record
    INSERT INTO sales (sale_number, product_id, quantity, unit_price, total_amount, customer_id, payment_method, notes)
    VALUES (v_sale_number, p_product_id, p_quantity, v_price, v_total, p_customer_id, p_payment_method, p_notes);
    
    -- Update product stock
    UPDATE products 
    SET quantity = quantity - p_quantity,
        updated_at = NOW()
    WHERE id = p_product_id;
    
    -- Record stock adjustment
    INSERT INTO stock_adjustments (adjustment_number, product_id, adjustment_type, quantity_change, previous_quantity, new_quantity, reason, adjusted_by)
    VALUES (
        CONCAT('ADJ-', DATE_FORMAT(NOW(), '%Y%m%d-'), LPAD(FLOOR(RAND() * 10000), 4, '0')),
        p_product_id,
        'remove',
        p_quantity,
        v_current_stock,
        v_current_stock - p_quantity,
        'Sale recorded',
        'system'
    );
    
    COMMIT;
    
    SELECT v_sale_number as sale_number, v_total as total_amount;
END//

CREATE PROCEDURE sp_get_low_stock_products(IN p_threshold INT DEFAULT NULL)
BEGIN
    IF p_threshold IS NULL THEN
        SELECT p.*, 
               (p.quantity * p.price) as total_value,
               p.low_stock_threshold
        FROM products p
        WHERE p.quantity <= p.low_stock_threshold
        ORDER BY (p.quantity / p.low_stock_threshold) ASC;
    ELSE
        SELECT p.*, 
               (p.quantity * p.price) as total_value,
               p.low_stock_threshold
        FROM products p
        WHERE p.quantity <= p_threshold
        ORDER BY p.quantity ASC;
    END IF;
END//

CREATE PROCEDURE sp_generate_sales_report(
    IN p_start_date DATE,
    IN p_end_date DATE
)
BEGIN
    -- Sales summary
    SELECT 
        DATE(s.sale_date) as sale_date,
        COUNT(DISTINCT s.sale_number) as transaction_count,
        SUM(s.quantity) as total_quantity,
        SUM(s.total_amount) as total_revenue,
        AVG(s.total_amount) as average_sale
    FROM sales s
    WHERE DATE(s.sale_date) BETWEEN p_start_date AND p_end_date
    GROUP BY DATE(s.sale_date)
    ORDER BY sale_date DESC;
    
    -- Product performance
    SELECT 
        p.name as product_name,
        p.category,
        SUM(s.quantity) as total_sold,
        SUM(s.total_amount) as total_revenue,
        AVG(s.unit_price) as average_price
    FROM sales s
    JOIN products p ON s.product_id = p.id
    WHERE DATE(s.sale_date) BETWEEN p_start_date AND p_end_date
    GROUP BY p.id, p.name, p.category
    ORDER BY total_revenue DESC
    LIMIT 10;
    
    -- Category performance
    SELECT 
        p.category,
        COUNT(DISTINCT s.id) as sale_count,
        SUM(s.quantity) as total_quantity,
        SUM(s.total_amount) as total_revenue
    FROM sales s
    JOIN products p ON s.product_id = p.id
    WHERE DATE(s.sale_date) BETWEEN p_start_date AND p_end_date
    GROUP BY p.category
    ORDER BY total_revenue DESC;
END//

DELIMITER ;

-- ===== TRIGGERS =====
DELIMITER //

-- Update product timestamp on sale
CREATE TRIGGER trg_update_product_on_sale
AFTER INSERT ON sales
FOR EACH ROW
BEGIN
    UPDATE products 
    SET updated_at = NOW()
    WHERE id = NEW.product_id;
END//

-- Audit product changes
CREATE TRIGGER trg_audit_product_update
AFTER UPDATE ON products
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values, new_values)
    VALUES (
        'products',
        NEW.id,
        'UPDATE',
        JSON_OBJECT(
            'name', OLD.name,
            'quantity', OLD.quantity,
            'price', OLD.price,
            'category', OLD.category
        ),
        JSON_OBJECT(
            'name', NEW.name,
            'quantity', NEW.quantity,
            'price', NEW.price,
            'category', NEW.category
        )
    );
END//

-- Audit product deletion
CREATE TRIGGER trg_audit_product_delete
AFTER DELETE ON products
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values)
    VALUES (
        'products',
        OLD.id,
        'DELETE',
        JSON_OBJECT(
            'name', OLD.name,
            'quantity', OLD.quantity,
            'price', OLD.price,
            'category', OLD.category
        )
    );
END//

DELIMITER ;

-- ===== DEFAULT DATA =====
INSERT INTO categories (name, description, sort_order) VALUES
('Electronics', 'Electronic devices and accessories', 1),
('Clothing', 'Apparel and clothing items', 2),
('Groceries', 'Food and household items', 3),
('Stationery', 'Office and school supplies', 4),
('Other', 'Miscellaneous items', 99);

-- Sample products
INSERT INTO products (sku, name, description, category, quantity, price, cost, low_stock_threshold) VALUES
('LAP-001', 'Laptop Pro', 'High-performance laptop', 'Electronics', 10, 1299.99, 899.99, 3),
('PHN-001', 'Smartphone X', 'Latest smartphone model', 'Electronics', 25, 899.99, 599.99, 5),
('TSH-001', 'Cotton T-Shirt', '100% cotton t-shirt', 'Clothing', 50, 19.99, 8.99, 10),
('BOK-001', 'Notebook Set', 'Set of 3 notebooks', 'Stationery', 100, 12.99, 4.99, 20),
('MIL-001', 'Fresh Milk', '1L fresh milk', 'Groceries', 30, 2.99, 1.49, 15);

-- Sample user (password: admin123)
INSERT INTO users (username, email, password_hash, full_name, role) VALUES
('admin', 'admin@inventory.com', '$2y$10$YourHashedPasswordHere', 'System Administrator', 'admin'),
('manager', 'manager@inventory.com', '$2y$10$YourHashedPasswordHere', 'Store Manager', 'manager'),
('staff', 'staff@inventory.com', '$2y$10$YourHashedPasswordHere', 'Sales Staff', 'staff');

-- ===== INDEXES FOR PERFORMANCE =====
CREATE INDEX idx_products_price ON products(price);
CREATE INDEX idx_products_quantity ON products(quantity);
CREATE INDEX idx_sales_customer ON sales(customer_id);
CREATE INDEX idx_sales_payment ON sales(payment_method);
CREATE INDEX idx_customers_balance ON customers(balance);

-- ===== DATABASE BACKUP SCRIPT =====
-- This would typically be in a separate backup.sh or .bat file
-- mysqldump -u root -p inventory_db > inventory_backup_$(date +%Y%m%d).sql

-- ===== NOTES =====
-- 1. Always backup database before making structural changes
-- 2. Use transactions for critical operations (sales, stock adjustments)
-- 3. Implement proper user authentication and authorization
-- 4. Regular maintenance: optimize tables, update statistics
-- 5. Consider partitioning large tables by date for better performance