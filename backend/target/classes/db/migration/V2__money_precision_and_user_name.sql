-- Fix rows that would violate the new NOT NULL rules (none expected; validation always required them).
UPDATE expenses SET amount = 0 WHERE amount IS NULL;
UPDATE expenses SET `date` = CURRENT_DATE WHERE `date` IS NULL;
UPDATE expenses SET title = 'Untitled' WHERE title IS NULL OR title = '';
UPDATE expenses SET category = 'Others' WHERE category IS NULL OR category = '';

-- Money: DOUBLE -> DECIMAL(12,2). Existing values are rounded to 2 decimals; nothing is deleted.
ALTER TABLE expenses
    MODIFY COLUMN amount   DECIMAL(12, 2) NOT NULL,
    MODIFY COLUMN `date`   DATE           NOT NULL,
    MODIFY COLUMN title    VARCHAR(255)   NOT NULL,
    MODIFY COLUMN category VARCHAR(255)   NOT NULL;

-- User display name (existing users keep NULL and are shown by email until they have one).
ALTER TABLE users ADD COLUMN name VARCHAR(100) NULL;

CREATE INDEX idx_expenses_user_date ON expenses (user_email, `date`);
