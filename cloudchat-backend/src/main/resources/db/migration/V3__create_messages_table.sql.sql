CREATE SEQUENCE IF NOT EXISTS cloudchat_messages_seq START WITH 1 INCREMENT BY 50;

CREATE TABLE IF NOT EXISTS cloudchat_messages (
    id                 BIGINT    PRIMARY KEY DEFAULT nextval('cloudchat_messages_seq'),
    thread_id          BIGINT    REFERENCES cloudchat_message_threads(id),
    content            TEXT,
    sender_id          INTEGER   NOT NULL,
    timestamp          TIMESTAMP,
    original_timestamp TIMESTAMP,
    is_edited          BOOLEAN   NOT NULL DEFAULT FALSE,
    is_deleted         BOOLEAN   NOT NULL DEFAULT FALSE,
    is_pinned          BOOLEAN   NOT NULL DEFAULT FALSE,
    is_read            BOOLEAN   NOT NULL DEFAULT FALSE,
    is_starred         BOOLEAN   NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_messages_thread_deleted_id
    ON cloudchat_messages (thread_id, is_deleted, id);

CREATE INDEX IF NOT EXISTS idx_messages_thread_id_sender_read
    ON cloudchat_messages (thread_id, id, sender_id, is_read);