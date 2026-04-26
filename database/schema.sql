CREATE DATABASE IF NOT EXISTS pharmacy_new;
USE pharmacy_new;

-- =======================
-- TABLES
-- =======================

CREATE TABLE users (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('Admin', 'Pharmacist', 'Cashier', 'Doctor', 'Supplier', 'Patient') NOT NULL,
    name VARCHAR(100) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE patients (
    patient_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    age INT CHECK (age > 0),
    gender ENUM('Male', 'Female', 'Other'),
    phone VARCHAR(20),
    address TEXT,
    blood_group VARCHAR(5),
    user_id INT NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE doctors (
    doctor_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    specialization VARCHAR(100),
    user_id INT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE suppliers (
    supplier_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    contact_person VARCHAR(100),
    phone VARCHAR(20),
    user_id INT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE employees (
    employee_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    user_id INT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE medicines (
    medicine_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(150) NOT NULL,
    brand VARCHAR(100),
    category VARCHAR(100),
    price DECIMAL(10,2) NOT NULL,
    stock INT NOT NULL CHECK (stock >= 0),
    expiry_date DATE NOT NULL,
    reorder_level INT DEFAULT 10,
    supplier_id INT,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id) ON DELETE SET NULL
);

CREATE TABLE prescriptions (
    prescription_id INT PRIMARY KEY AUTO_INCREMENT,
    patient_id INT NOT NULL,
    doctor_id INT NOT NULL,
    prescription_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    status ENUM('Pending', 'Fulfilled') DEFAULT 'Pending',
    FOREIGN KEY (patient_id) REFERENCES patients(patient_id) ON DELETE CASCADE,
    FOREIGN KEY (doctor_id) REFERENCES doctors(doctor_id) ON DELETE CASCADE
);

CREATE TABLE prescription_items (
    item_id INT PRIMARY KEY AUTO_INCREMENT,
    prescription_id INT NOT NULL,
    medicine_id INT NOT NULL,
    quantity INT NOT NULL,
    dosage VARCHAR(100),
    FOREIGN KEY (prescription_id) REFERENCES prescriptions(prescription_id) ON DELETE CASCADE,
    FOREIGN KEY (medicine_id) REFERENCES medicines(medicine_id) ON DELETE CASCADE
);

CREATE TABLE sales (
    sale_id INT PRIMARY KEY AUTO_INCREMENT,
    patient_id INT NOT NULL,
    cashier_id INT NOT NULL,
    sale_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    total_amount DECIMAL(12,2) NOT NULL,
    payment_mode ENUM('Cash', 'Card', 'UPI') DEFAULT 'Cash',
    FOREIGN KEY (patient_id) REFERENCES patients(patient_id) ON DELETE CASCADE,
    FOREIGN KEY (cashier_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE sale_items (
    sale_item_id INT PRIMARY KEY AUTO_INCREMENT,
    sale_id INT NOT NULL,
    medicine_id INT NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (sale_id) REFERENCES sales(sale_id) ON DELETE CASCADE,
    FOREIGN KEY (medicine_id) REFERENCES medicines(medicine_id) ON DELETE CASCADE
);

CREATE TABLE purchase_orders (
    order_id INT PRIMARY KEY AUTO_INCREMENT,
    supplier_id INT NOT NULL,
    pharmacist_id INT NOT NULL,
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('Pending', 'Delivered', 'Cancelled') DEFAULT 'Pending',
    total_amount DECIMAL(12,2) DEFAULT 0,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id) ON DELETE CASCADE,
    FOREIGN KEY (pharmacist_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE order_items (
    order_item_id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL,
    medicine_id INT NOT NULL,
    quantity INT NOT NULL,
    unit_cost DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES purchase_orders(order_id) ON DELETE CASCADE,
    FOREIGN KEY (medicine_id) REFERENCES medicines(medicine_id) ON DELETE CASCADE
);

CREATE TABLE appointments (
    appointment_id INT PRIMARY KEY AUTO_INCREMENT,
    patient_user_id INT NOT NULL,
    doctor_user_id INT NOT NULL,
    appointment_date DATETIME NOT NULL,
    status ENUM('Scheduled', 'Completed', 'Cancelled') DEFAULT 'Scheduled',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (doctor_user_id) REFERENCES users(user_id) ON DELETE CASCADE
);


-- =======================
-- VIEWS
-- =======================

CREATE VIEW vw_low_stock AS
SELECT medicine_id, name, brand, category, stock, reorder_level
FROM medicines
WHERE stock <= reorder_level;

CREATE VIEW vw_expired_medicines AS
SELECT medicine_id, name, brand, category, expiry_date, stock
FROM medicines
WHERE expiry_date < CURDATE();

CREATE VIEW vw_sales_report AS
SELECT 
    s.sale_id,
    s.sale_date,
    p.name AS patient_name,
    u.name AS cashier_name,
    s.total_amount,
    s.payment_mode
FROM sales s
JOIN patients p ON s.patient_id = p.patient_id
JOIN users u ON s.cashier_id = u.user_id;

CREATE VIEW vw_prescription_details AS
SELECT 
    p.prescription_id,
    p.prescription_date,
    pat.name AS patient_name,
    doc.name AS doctor_name,
    m.name AS medicine_name,
    pi.quantity,
    pi.dosage,
    p.status
FROM prescriptions p
JOIN patients pat ON p.patient_id = pat.patient_id
JOIN doctors doc ON p.doctor_id = doc.doctor_id
JOIN prescription_items pi ON p.prescription_id = pi.prescription_id
JOIN medicines m ON pi.medicine_id = m.medicine_id;


-- =======================
-- TRIGGERS
-- =======================

DELIMITER //

CREATE TRIGGER trg_after_sale
AFTER INSERT ON sale_items
FOR EACH ROW
BEGIN
    UPDATE medicines 
    SET stock = stock - NEW.quantity
    WHERE medicine_id = NEW.medicine_id;
END //

CREATE TRIGGER trg_block_delete_medicine
BEFORE DELETE ON medicines
FOR EACH ROW
BEGIN
    DECLARE v_count INT;
    SELECT COUNT(*) INTO v_count 
    FROM prescription_items pi
    JOIN prescriptions p ON pi.prescription_id = p.prescription_id
    WHERE pi.medicine_id = OLD.medicine_id AND p.status = 'Pending';
    
    IF v_count > 0 THEN
        SIGNAL SQLSTATE '45000' 
        SET MESSAGE_TEXT = 'Cannot delete medicine: It is part of a pending prescription.';
    END IF;
END //

CREATE TRIGGER trg_expiry_flag
BEFORE INSERT ON medicines
FOR EACH ROW
BEGIN
    -- Throw an error if an expired medicine is being inserted
    IF NEW.expiry_date < CURDATE() THEN
        SIGNAL SQLSTATE '45000' 
        SET MESSAGE_TEXT = 'Cannot insert expired medicines.';
    END IF;
END //

CREATE TRIGGER trg_after_po_delivery
AFTER UPDATE ON purchase_orders
FOR EACH ROW
BEGIN
    -- Update stock automatically when PO is marked Delivered
    IF NEW.status = 'Delivered' AND OLD.status != 'Delivered' THEN
        UPDATE medicines m
        JOIN order_items oi ON m.medicine_id = oi.medicine_id
        SET m.stock = m.stock + oi.quantity
        WHERE oi.order_id = NEW.order_id;
    END IF;
END //

DELIMITER ;


-- =======================
-- STORED PROCEDURES
-- =======================

DELIMITER //

-- Process sale with transaction
CREATE PROCEDURE sp_sell_medicine(
    IN p_patient_id INT,
    IN p_cashier_id INT,
    IN p_payment_mode VARCHAR(20),
    IN p_medicine_id INT,
    IN p_quantity INT
)
BEGIN
    DECLARE v_stock INT;
    DECLARE v_price DECIMAL(10,2);
    DECLARE v_sale_id INT;
    DECLARE v_total DECIMAL(10,2);
    
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Sale failed. Transaction rolled back.';
    END;

    START TRANSACTION;
    
    SELECT stock, price INTO v_stock, v_price FROM medicines WHERE medicine_id = p_medicine_id FOR UPDATE;
    
    IF v_stock < p_quantity THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Insufficient stock.';
    END IF;
    
    SET v_total = v_price * p_quantity;
    
    INSERT INTO sales (patient_id, cashier_id, total_amount, payment_mode) 
    VALUES (p_patient_id, p_cashier_id, v_total, p_payment_mode);
    
    SET v_sale_id = LAST_INSERT_ID();
    
    INSERT INTO sale_items (sale_id, medicine_id, quantity, unit_price, total_price)
    VALUES (v_sale_id, p_medicine_id, p_quantity, v_price, v_total);
    
    COMMIT;
END //

CREATE PROCEDURE sp_generate_bill(IN p_sale_id INT)
BEGIN
    SELECT 
        s.sale_id,
        s.sale_date,
        p.name AS patient_name,
        p.phone AS patient_phone,
        m.name AS medicine_name,
        si.quantity,
        si.unit_price,
        si.total_price,
        s.total_amount,
        s.payment_mode
    FROM sales s
    JOIN patients p ON s.patient_id = p.patient_id
    JOIN sale_items si ON s.sale_id = si.sale_id
    JOIN medicines m ON si.medicine_id = m.medicine_id
    WHERE s.sale_id = p_sale_id;
END //

CREATE PROCEDURE sp_reorder_stock(IN p_medicine_id INT, IN p_pharmacist_id INT)
BEGIN
    DECLARE v_supplier_id INT;
    DECLARE v_qty INT;
    DECLARE v_order_id INT;
    
    SELECT supplier_id, reorder_level * 2 INTO v_supplier_id, v_qty 
    FROM medicines WHERE medicine_id = p_medicine_id;
    
    INSERT INTO purchase_orders (supplier_id, pharmacist_id, status)
    VALUES (v_supplier_id, p_pharmacist_id, 'Pending');
    
    SET v_order_id = LAST_INSERT_ID();
    
    INSERT INTO order_items (order_id, medicine_id, quantity, unit_cost)
    VALUES (v_order_id, p_medicine_id, v_qty, 0); -- unit_cost to be updated later
    
END //

DELIMITER ;
