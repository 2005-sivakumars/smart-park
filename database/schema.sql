-- SQL Schema for Smart Car Parking Website

-- 1. Users Table (with Wallet and Aadhar)
CREATE TABLE IF NOT EXISTS Users (
    user_id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    phone_number TEXT,
    address TEXT,
    aadhar_number TEXT UNIQUE,
    wallet_balance REAL DEFAULT 0.0,
    role TEXT DEFAULT 'user', -- 'user' or 'admin'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Parking Locations Table (e.g., Mall, City Center)
CREATE TABLE IF NOT EXISTS ParkingLocations (
    location_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    image_url TEXT,
    price_per_hour REAL NOT NULL,
    distance TEXT, -- Distance from user
    total_spots INTEGER,
    available_spots INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. Parking Slots Table (Linked to Locations)
CREATE TABLE IF NOT EXISTS ParkingSlots (
    slot_id INTEGER PRIMARY KEY AUTOINCREMENT,
    location_id INTEGER NOT NULL,
    slot_number TEXT NOT NULL, -- e.g., 'A1', 'B2'
    is_occupied BOOLEAN DEFAULT 0,
    FOREIGN KEY (location_id) REFERENCES ParkingLocations(location_id),
    UNIQUE(location_id, slot_number)
);

-- 4. Bookings Table
CREATE TABLE IF NOT EXISTS Bookings (
    booking_id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    slot_id INTEGER NOT NULL,
    start_time DATETIME NOT NULL,
    end_time DATETIME,
    total_amount REAL,
    status TEXT DEFAULT 'pending', -- 'pending', 'active', 'completed', 'cancelled'
    FOREIGN KEY (user_id) REFERENCES Users(user_id),
    FOREIGN KEY (slot_id) REFERENCES ParkingSlots(slot_id)
);

-- 5. Mechanics Table
CREATE TABLE IF NOT EXISTS Mechanics (
    mechanic_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    rating REAL,
    distance TEXT,
    phone TEXT,
    address TEXT,
    services TEXT, -- Comma separated services
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Seed Initial Data

-- Seed Users
INSERT OR IGNORE INTO Users (full_name, email, password_hash, address, aadhar_number, wallet_balance) VALUES
('John Doe', 'john@example.com', 'hashed_pw', '123 Main Street', 'XXXX-XXXX-XXXX', 500.0);

-- Seed Parking Locations
INSERT OR IGNORE INTO ParkingLocations (name, address, price_per_hour, distance, total_spots, available_spots) VALUES
('Central Mall Parking', '123 Main Street', 40.0, '0.5 km', 20, 12),
('City Center Parking', '456 Market Road', 30.0, '1.2 km', 20, 15);

-- Seed Parking Slots for Central Mall (Slot 1 to 20)
-- Using a loop or manual entries for 20 slots
INSERT OR IGNORE INTO ParkingSlots (location_id, slot_number, is_occupied) VALUES
(1, 'Slot 1', 0), (1, 'Slot 2', 0), (1, 'Slot 3', 0), (1, 'Slot 4', 1), (1, 'Slot 5', 1),
(1, 'Slot 6', 0), (1, 'Slot 7', 1), (1, 'Slot 8', 0), (1, 'Slot 9', 0), (1, 'Slot 10', 1),
(1, 'Slot 11', 1), (1, 'Slot 12', 0), (1, 'Slot 13', 1), (1, 'Slot 14', 0), (1, 'Slot 15', 0),
(1, 'Slot 16', 1), (1, 'Slot 17', 1), (1, 'Slot 18', 0), (1, 'Slot 19', 1), (1, 'Slot 20', 0);

-- Seed Parking Slots for City Center (Slot 1 to 20)
INSERT OR IGNORE INTO ParkingSlots (location_id, slot_number, is_occupied) VALUES
(2, 'Slot 1', 0), (2, 'Slot 2', 0), (2, 'Slot 3', 0), (2, 'Slot 4', 0), (2, 'Slot 5', 0),
(2, 'Slot 6', 1), (2, 'Slot 7', 0), (2, 'Slot 8', 0), (2, 'Slot 9', 1), (2, 'Slot 10', 0),
(2, 'Slot 11', 0), (2, 'Slot 12', 0), (2, 'Slot 13', 0), (2, 'Slot 14', 1), (2, 'Slot 15', 0),
(2, 'Slot 16', 0), (2, 'Slot 17', 0), (2, 'Slot 18', 0), (2, 'Slot 19', 0), (2, 'Slot 20', 1);

-- Seed Mechanics
INSERT OR IGNORE INTO Mechanics (name, rating, distance, phone, address, services) VALUES
('Auto Care Center', 4.5, '1.2 km', '+91 9876543210', '123 Service Road, City Center', 'Emergency Repair, Battery Service, Towing'),
('Quick Fix Auto', 4.2, '2.5 km', '+91 9876543211', '456 Mechanic Street, Industrial Area', 'Tire Service, Engine Repair, Jump Start');
