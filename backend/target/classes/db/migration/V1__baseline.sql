-- Baseline: the schema Hibernate (ddl-auto=update) created in earlier versions of the app.
-- Existing databases skip this file (spring.flyway.baseline-version=1); new databases run it.
CREATE TABLE users (
    email    VARCHAR(255) NOT NULL,
    password VARCHAR(255),
    PRIMARY KEY (email)
) ENGINE = InnoDB;

CREATE TABLE expenses (
    id          BIGINT NOT NULL AUTO_INCREMENT,
    amount      DOUBLE,
    category    VARCHAR(255),
    `date`      DATE,
    description VARCHAR(255),
    title       VARCHAR(255),
    user_email  VARCHAR(255),
    PRIMARY KEY (id),
    CONSTRAINT fk_expenses_user FOREIGN KEY (user_email) REFERENCES users (email)
) ENGINE = InnoDB;
