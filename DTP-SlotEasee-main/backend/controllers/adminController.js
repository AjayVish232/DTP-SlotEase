const pool = require('../config/db');

// Admin: Get analytics dashboard
exports.getAnalytics = async (req, res) => {
  try {
    // Total bookings
    const { rows: bookingStats } = await pool.query(`
      SELECT 
        COUNT(*) as total_bookings,
        COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN 1 ELSE 0 END), 0) as paid_bookings,
        COALESCE(SUM(CASE WHEN payment_status = 'pending' THEN 1 ELSE 0 END), 0) as pending_bookings,
        COALESCE(SUM(CASE WHEN payment_status = 'failed' THEN 1 ELSE 0 END), 0) as failed_bookings
      FROM bookings
    `);

    // Revenue
    const { rows: revenue } = await pool.query(`
      SELECT COALESCE(SUM(amount), 0) as total_revenue
      FROM payments WHERE status = 'success'
    `);

    // Load per section
    const { rows: sectionLoad } = await pool.query(`
      SELECT 
        ds.id, ds.name, ds.location,
        COALESCE(SUM(CASE WHEN s.status = 'available' AND s.date >= date('now') THEN 1 ELSE 0 END), 0) as available,
        COALESCE(SUM(CASE WHEN s.status = 'booked' AND s.date >= date('now') THEN 1 ELSE 0 END), 0) as booked,
        COALESCE(SUM(CASE WHEN s.date >= date('now') THEN 1 ELSE 0 END), 0) as total,
        CASE 
          WHEN COALESCE(SUM(CASE WHEN s.date >= date('now') THEN 1 ELSE 0 END), 0) > 0 
          THEN ROUND(
            CAST(COALESCE(SUM(CASE WHEN s.status = 'booked' AND s.date >= date('now') THEN 1 ELSE 0 END), 0) AS REAL) / 
            CAST(COALESCE(SUM(CASE WHEN s.date >= date('now') THEN 1 ELSE 0 END), 1) AS REAL) * 100, 1)
          ELSE 0 
        END as load_percentage
      FROM dtp_sections ds
      LEFT JOIN slots s ON s.section_id = ds.id
      GROUP BY ds.id
      ORDER BY ds.id
    `);

    // Recent bookings
    const { rows: recentBookings } = await pool.query(`
      SELECT b.*, u.name as student_name, u.email as student_email,
             s.date, s.start_time, s.end_time,
             ds.name as section_name
      FROM bookings b
      JOIN users u ON u.id = b.student_id
      JOIN slots s ON s.id = b.slot_id
      JOIN dtp_sections ds ON ds.id = s.section_id
      ORDER BY b.created_at DESC
      LIMIT 20
    `);

    // User count
    const { rows: userStats } = await pool.query(`
      SELECT 
        COUNT(*) as total_users,
        COALESCE(SUM(CASE WHEN role = 'student' THEN 1 ELSE 0 END), 0) as students,
        COALESCE(SUM(CASE WHEN role = 'staff' THEN 1 ELSE 0 END), 0) as staff,
        COALESCE(SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END), 0) as admins
      FROM users
    `);

    res.json({
      bookings: bookingStats[0],
      revenue: revenue[0],
      sectionLoad,
      recentBookings,
      users: userStats[0],
    });
  } catch (err) {
    console.error('Analytics error:', err);
    res.status(500).json({ error: 'Failed to fetch analytics.' });
  }
};

// Admin: Add a new DTP section
exports.addSection = async (req, res) => {
  try {
    const { name, location, total_slots } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Section name is required.' });
    }

    const { rows } = await pool.query(
      'INSERT INTO dtp_sections (name, location, total_slots) VALUES ($1, $2, $3) RETURNING *',
      [name, location || '', total_slots || 10]
    );

    const { saveDB } = require('../config/db');
    saveDB();

    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('Add section error:', err);
    res.status(500).json({ error: 'Failed to add section.' });
  }
};

// Admin: Delete a section
exports.deleteSection = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM slots WHERE section_id = $1', [id]);
    await pool.query('DELETE FROM dtp_sections WHERE id = $1', [id]);
    const { saveDB } = require('../config/db');
    saveDB();
    res.json({ message: 'Section deleted.' });
  } catch (err) {
    console.error('Delete section error:', err);
    res.status(500).json({ error: 'Failed to delete section.' });
  }
};

// Admin: Add slots to a section
exports.addSlots = async (req, res) => {
  try {
    const { section_id, date, slots } = req.body;
    if (!section_id || !date || !slots || !Array.isArray(slots)) {
      return res.status(400).json({ error: 'section_id, date, and slots array are required.' });
    }

    const inserted = [];
    for (const slot of slots) {
      const { rows } = await pool.query(
        "INSERT INTO slots (section_id, date, start_time, end_time, status) VALUES ($1, $2, $3, $4, 'available') RETURNING *",
        [section_id, date, slot.start_time, slot.end_time]
      );
      inserted.push(rows[0]);
    }

    const { saveDB } = require('../config/db');
    saveDB();

    res.status(201).json(inserted);
  } catch (err) {
    console.error('Add slots error:', err);
    res.status(500).json({ error: 'Failed to add slots.' });
  }
};

// Admin: Toggle slot availability
exports.toggleSlot = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !['available', 'unavailable'].includes(status)) {
      return res.status(400).json({ error: 'Status must be "available" or "unavailable".' });
    }

    await pool.query(
      'UPDATE slots SET status = $1 WHERE id = $2',
      [status, id]
    );

    const { rows } = await pool.query('SELECT * FROM slots WHERE id = $1', [id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Slot not found.' });
    }

    const { saveDB } = require('../config/db');
    saveDB();

    res.json(rows[0]);
  } catch (err) {
    console.error('Toggle slot error:', err);
    res.status(500).json({ error: 'Failed to update slot.' });
  }
};

// Admin: Get all users
exports.getUsers = async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC'
    );
    res.json(rows);
  } catch (err) {
    console.error('Get users error:', err);
    res.status(500).json({ error: 'Failed to fetch users.' });
  }
};
