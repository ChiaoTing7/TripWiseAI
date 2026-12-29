
CREATE DATABASE IF NOT EXISTS tripwise_ai
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE tripwise_ai;

-- 1. USERS
CREATE TABLE users (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. REFRESH TOKENS
CREATE TABLE refresh_tokens (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL UNIQUE,
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    expires_at DATETIME NOT NULL,
    revoked_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_refresh_tokens_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. TRIPS
CREATE TABLE trips (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(150) NOT NULL,
    destination_mode ENUM('specified', 'ideas') NOT NULL DEFAULT 'specified',
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    adults INT UNSIGNED NOT NULL DEFAULT 1,
    children INT UNSIGNED NOT NULL DEFAULT 0,
    budget_level VARCHAR(50) NULL,
    currency CHAR(3) NOT NULL DEFAULT 'MYR',
    pace VARCHAR(30) NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'saved',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_trips_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT chk_trip_dates
        CHECK (end_date >= start_date),

    CONSTRAINT chk_trip_adults
        CHECK (adults >= 1),

    INDEX idx_trips_user_id (user_id),
    INDEX idx_trips_status (status)
) ENGINE=InnoDB;

-- 4. TRIP DESTINATIONS
CREATE TABLE trip_destinations (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    trip_id BIGINT UNSIGNED NOT NULL,
    destination_name VARCHAR(150) NOT NULL,
    destination_region VARCHAR(150) NULL,
    sort_order INT UNSIGNED NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_destinations_trip
        FOREIGN KEY (trip_id)
        REFERENCES trips(id)
        ON DELETE CASCADE,

    UNIQUE KEY uq_destination_order (trip_id, sort_order)
) ENGINE=InnoDB;

-- 5. TRIP INTERESTS
CREATE TABLE trip_interests (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    trip_id BIGINT UNSIGNED NOT NULL,
    interest VARCHAR(50) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_interests_trip
        FOREIGN KEY (trip_id)
        REFERENCES trips(id)
        ON DELETE CASCADE,

    UNIQUE KEY uq_trip_interest (trip_id, interest)
) ENGINE=InnoDB;

-- 6. TRIP CONSTRAINTS
CREATE TABLE trip_constraints (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    trip_id BIGINT UNSIGNED NOT NULL,
    constraint_type ENUM(
        'accessibility',
        'dietary',
        'must_do',
        'avoid'
    ) NOT NULL,
    constraint_value VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_constraints_trip
        FOREIGN KEY (trip_id)
        REFERENCES trips(id)
        ON DELETE CASCADE,

    UNIQUE KEY uq_trip_constraint (
        trip_id,
        constraint_type,
        constraint_value
    )
) ENGINE=InnoDB;

-- 7. ITINERARY DAYS
CREATE TABLE itinerary_days (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    trip_id BIGINT UNSIGNED NOT NULL,
    destination_id BIGINT UNSIGNED NULL,
    day_number INT UNSIGNED NOT NULL,
    date DATE NOT NULL,
    title VARCHAR(150) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_days_trip
        FOREIGN KEY (trip_id)
        REFERENCES trips(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_days_destination
        FOREIGN KEY (destination_id)
        REFERENCES trip_destinations(id)
        ON DELETE SET NULL,

    UNIQUE KEY uq_trip_day_number (trip_id, day_number),
    UNIQUE KEY uq_trip_day_date (trip_id, date),

    CHECK (day_number >= 1)
) ENGINE=InnoDB;

-- 8. ACTIVITIES
CREATE TABLE activities (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    itinerary_day_id BIGINT UNSIGNED NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NULL,
    category VARCHAR(50) NULL,
    location VARCHAR(255) NULL,
    start_time TIME NULL,
    duration_minutes INT UNSIGNED NULL,
    estimated_cost DECIMAL(12,2) NULL,
    image_url TEXT NULL,
    reason TEXT NULL,
    provenance VARCHAR(50) NULL,
    transport_mode VARCHAR(50) NULL,
    transport_duration_minutes INT UNSIGNED NULL,
    transport_estimated_cost DECIMAL(12,2) NULL,
    sort_order INT UNSIGNED NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_activities_day
        FOREIGN KEY (itinerary_day_id)
        REFERENCES itinerary_days(id)
        ON DELETE CASCADE,

    CONSTRAINT chk_activity_cost
        CHECK (estimated_cost IS NULL OR estimated_cost >= 0),

    CONSTRAINT chk_transport_cost
        CHECK (
            transport_estimated_cost IS NULL
            OR transport_estimated_cost >= 0
        ),

    UNIQUE KEY uq_activity_order (
        itinerary_day_id,
        sort_order
    )
) ENGINE=InnoDB;
