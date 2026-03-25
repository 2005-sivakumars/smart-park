const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '../client')));

// Database Setup
const dbPath = path.join(__dirname, '../database/parking.db');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error connecting to database:', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        // Only initialize if the database is new or empty
        db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='Users'", (err, row) => {
            if (!row) {
                initializeDatabase();
            } else {
                console.log('Database already exists, skipping initialization.');
            }
        });
    }
});

function initializeDatabase() {
    const schema = fs.readFileSync(path.join(__dirname, '../database/schema.sql'), 'utf8');
    db.exec(schema, (err) => {
        if (err) {
            console.error('Error initializing database:', err.message);
        } else {
            console.log('Database schema initialized.');
        }
    });
}

// API Endpoints

// 1. User Registration
app.post('/api/register', (req, res) => {
    const { full_name, email, password, address, aadhar_number } = req.body;
    const sql = `INSERT INTO Users (full_name, email, password_hash, address, aadhar_number) VALUES (?, ?, ?, ?, ?)`;
    db.run(sql, [full_name, email, password, address, aadhar_number], function(err) {
        if (err) {
            return res.status(400).json({ error: err.message });
        }
        res.json({ message: 'User registered successfully', user_id: this.lastID });
    });
});

// 2. Get User Info
app.get('/api/user/:id', (req, res) => {
    db.get('SELECT user_id, full_name, email, address, aadhar_number, wallet_balance FROM Users WHERE user_id = ?', [req.params.id], (err, user) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(user);
    });
});

// 3. Get User Bookings
app.get('/api/user/:id/bookings', (req, res) => {
    const sql = `
        SELECT b.*, s.slot_number, l.name as location_name 
        FROM Bookings b
        JOIN ParkingSlots s ON b.slot_id = s.slot_id
        JOIN ParkingLocations l ON s.location_id = l.location_id
        WHERE b.user_id = ?
        ORDER BY b.start_time DESC
    `;
    db.all(sql, [req.params.id], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// 4. Get All Parking Locations
app.get('/api/locations', (req, res) => {
    db.all('SELECT * FROM ParkingLocations', [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// 5. Get Slots for a Location
app.get('/api/locations/:id/slots', (req, res) => {
    db.all('SELECT * FROM ParkingSlots WHERE location_id = ?', [req.params.id], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// 6. Get All Mechanics
app.get('/api/mechanics', (req, res) => {
    db.all('SELECT * FROM Mechanics', [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// 7. Wallet: Add Money
app.post('/api/wallet/add', (req, res) => {
    const { user_id, amount } = req.body;
    db.run('UPDATE Users SET wallet_balance = wallet_balance + ? WHERE user_id = ?', [amount, user_id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Wallet updated successfully' });
    });
});

// 8. Book a Slot
app.post('/api/book', (req, res) => {
    const { user_id, slot_id, start_time } = req.body;
    
    db.serialize(() => {
        db.run('BEGIN TRANSACTION');
        
        // Update slot
        db.run('UPDATE ParkingSlots SET is_occupied = 1 WHERE slot_id = ?', [slot_id], (err) => {
            if (err) { db.run('ROLLBACK'); return res.status(500).json({ error: err.message }); }
            
            // Create booking
            db.run('INSERT INTO Bookings (user_id, slot_id, start_time, status) VALUES (?, ?, ?, ?)', 
                [user_id, slot_id, start_time, 'active'], function(err) {
                if (err) { db.run('ROLLBACK'); return res.status(500).json({ error: err.message }); }
                
                db.run('COMMIT');
                res.json({ message: 'Booking successful', booking_id: this.lastID });
            });
        });
    });
});

// 9. Release a Slot
app.post('/api/release', (req, res) => {
    const { booking_id, end_time, total_amount } = req.body;
    
    db.get('SELECT slot_id FROM Bookings WHERE booking_id = ?', [booking_id], (err, booking) => {
        if (err || !booking) return res.status(404).json({ error: 'Booking not found' });

        db.serialize(() => {
            db.run('BEGIN TRANSACTION');
            db.run('UPDATE Bookings SET status = ?, end_time = ?, total_amount = ? WHERE booking_id = ?', 
                ['completed', end_time, total_amount, booking_id], (err) => {
                if (err) { db.run('ROLLBACK'); return res.status(500).json({ error: err.message }); }
                
                db.run('UPDATE ParkingSlots SET is_occupied = 0 WHERE slot_id = ?', [booking.slot_id], (err) => {
                    if (err) { db.run('ROLLBACK'); return res.status(500).json({ error: err.message }); }
                    
                    db.run('COMMIT');
                    res.json({ message: 'Slot released successfully' });
                });
            });
        });
    });
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
