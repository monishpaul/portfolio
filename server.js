// ================================================
// MONISH PAUL — PORTFOLIO BACKEND (server.js)
// Express + TiDB Cloud + dotenv (AUTO DB CREATE)
// ================================================

const express = require('express');
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');
const cors = require('cors');

dotenv.config();
const app = express();
const PORT = process.env.PORT || 4000;

// ===== MIDDLEWARE =====
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

// ===== DATABASE CONNECTION =====
let db;

async function connectDB() {
  try {
    // Connect WITHOUT database first
    db = await mysql.createPool({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT || 4000,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      ssl: { rejectUnauthorized: true },
      waitForConnections: true,
      connectionLimit: 10,
    });

    console.log('✓ Connected to TiDB Cloud');

    // Create DB if not exists
    await db.query(`CREATE DATABASE IF NOT EXISTS portfolio_db`);
    await db.query(`USE portfolio_db`);

    console.log('✓ Database ready');

    // Create table
    await db.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(150) NOT NULL,
        message TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('✓ Table initialized');

  } catch (err) {
    console.error('✗ DB Connection failed:', err.message);
  }
}

// ===== ROUTES =====

// Serve portfolio
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Contact form API
app.post('/api/contact', async (req, res) => {
  if (!db) {
    return res.status(500).json({ success: false, error: "Database not connected" });
  }

  const { name, email, message } = req.body;

  // Validation
  if (!name || !email || !message) {
    return res.status(400).json({ success: false, error: 'All fields required.' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ success: false, error: 'Invalid email format.' });
  }

  try {
    await db.execute(
      'INSERT INTO users (name, email, message) VALUES (?, ?, ?)',
      [name.trim(), email.trim(), message.trim()]
    );

    console.log(`✉ New message from ${name} <${email}>`);

    res.json({ success: true, message: 'Message saved successfully!' });

  } catch (err) {
    console.error('DB insert error:', err.message);
    res.status(500).json({ success: false, error: 'Server error. Try again later.' });
  }
});

// Get all messages
app.get('/api/messages', async (req, res) => {
  if (!db) {
    return res.status(500).json({ success: false, error: "Database not connected" });
  }

  try {
    const [rows] = await db.execute(
      'SELECT * FROM users ORDER BY created_at DESC'
    );

    res.json({ success: true, data: rows });

  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    name: 'Monish Paul Portfolio',
    reg: '25AIMB39'
  });
});

// ===== START SERVER =====
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`\n✦ Monish Paul Portfolio Server`);
    console.log(`✦ Running at http://localhost:${PORT}`);
    console.log(`✦ Reg: 25AIMB39 | Kristu Jayanti University\n`);
  });
});