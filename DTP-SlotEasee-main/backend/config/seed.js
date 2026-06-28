const pool = require('./db');
const { saveDB } = require('./db');
const bcrypt = require('bcryptjs');

const initDB = async () => {
  try {
    // Create tables with SQLite syntax
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(150) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) DEFAULT 'student',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS dtp_sections (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name VARCHAR(100) NOT NULL,
        location VARCHAR(200),
        total_slots INT DEFAULT 10
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS slots (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        section_id INT REFERENCES dtp_sections(id) ON DELETE CASCADE,
        date DATE NOT NULL,
        start_time TIME NOT NULL,
        end_time TIME NOT NULL,
        status VARCHAR(20) DEFAULT 'available'
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INT REFERENCES users(id) ON DELETE CASCADE,
        slot_id INT REFERENCES slots(id) ON DELETE CASCADE,
        payment_status VARCHAR(20) DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        booking_id INT REFERENCES bookings(id) ON DELETE CASCADE,
        razorpay_order_id VARCHAR(100),
        razorpay_payment_id VARCHAR(100),
        amount DECIMAL(10,2) DEFAULT 50.00,
        status VARCHAR(20) DEFAULT 'pending'
      )
    `);

    // Check if seed data exists
    const { rows } = await pool.query('SELECT COUNT(*) as count FROM users');
    if (rows[0].count === 0) {
      // Seed users
      const adminPass = await bcrypt.hash('admin123', 10);
      const staffPass = await bcrypt.hash('staff123', 10);
      const studentPass = await bcrypt.hash('student123', 10);

      const users = [
        ['Admin User', 'admin@dtp.edu', adminPass, 'admin'],
        ['Staff Member', 'staff@dtp.edu', staffPass, 'staff'],
        ['Staff DTP-B', 'staff2@dtp.edu', staffPass, 'staff'],
        ['Rahul Kumar', 'rahul@student.edu', studentPass, 'student'],
        ['Priya Sharma', 'priya@student.edu', studentPass, 'student'],
        ['Amit Singh', 'amit@student.edu', studentPass, 'student'],
      ];

      for (const [name, email, password, role] of users) {
        await pool.query(
          'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4)',
          [name, email, password, role]
        );
      }

      // Seed DTP sections
      const sections = [
        ['DTP Section A', 'Main Building, Room 101', 8],
        ['DTP Section B', 'Library Block, Room 203', 6],
        ['DTP Section C', 'Science Block, Ground Floor', 10],
        ['DTP Section D', 'Admin Wing, Room 305', 5],
      ];

      for (const [name, location, total_slots] of sections) {
        await pool.query(
          'INSERT INTO dtp_sections (name, location, total_slots) VALUES ($1, $2, $3)',
          [name, location, total_slots]
        );
      }

      // Seed slots for next 7 days
      const timeSlots = [
        ['09:00', '10:00'],
        ['10:00', '11:00'],
        ['11:00', '12:00'],
        ['13:00', '14:00'],
        ['14:00', '15:00'],
        ['15:00', '16:00'],
        ['16:00', '17:00'],
      ];

      for (let sectionId = 1; sectionId <= 4; sectionId++) {
        for (let day = 0; day < 7; day++) {
          const date = new Date();
          date.setDate(date.getDate() + day);
          const dateStr = date.toISOString().split('T')[0];

          for (const [start, end] of timeSlots) {
            const status = Math.random() < 0.1 ? 'unavailable' : 'available';
            await pool.query(
              'INSERT INTO slots (section_id, date, start_time, end_time, status) VALUES ($1, $2, $3, $4, $5)',
              [sectionId, dateStr, start, end, status]
            );
          }
        }
      }

      console.log('✅ Seed data inserted successfully');
    } else {
      console.log('ℹ️  Database already has data, skipping seed');
    }

    saveDB();
    console.log('✅ Database initialized successfully (SQLite)');
  } catch (err) {
    console.error('❌ Database initialization failed:', err.message);
    throw err;
  }
};

module.exports = initDB;
