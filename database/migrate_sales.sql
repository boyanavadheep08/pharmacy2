ALTER TABLE sales MODIFY COLUMN patient_id INT NULL;
ALTER TABLE sales ADD COLUMN patient_user_id INT NULL;
ALTER TABLE sales ADD FOREIGN KEY (patient_user_id) REFERENCES users(user_id) ON DELETE SET NULL;
