CREATE SEQUENCE IF NOT EXISTS user_data_seq START WITH 1 INCREMENT BY 50;

CREATE TABLE IF NOT EXISTS user_data (
    id          INTEGER      PRIMARY KEY DEFAULT nextval('user_data_seq'),
    email       VARCHAR(255) NOT NULL UNIQUE,
    username    VARCHAR(255) NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,
    role        VARCHAR(32),
    created_at  TIMESTAMP    NOT NULL,
    last_login  TIMESTAMP    NOT NULL
);