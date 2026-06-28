const pool = require('../config/db');

// Create a booking
exports.createBooking = async (req, res) => {
  try {
    const { slot_id } = req.body;
    const student_id = req.user.id;

    if (!slot_id) {
      return res.status(400).json({ error: 'Slot ID is required.' });
    }

    // Check slot availability
    const { rows: slots } = await pool.query(
      'SELECT * FROM slots WHERE id = $1',
      [slot_id]
    );

    if (slots.length === 0) {
      return res.status(404).json({ error: 'Slot not found.' });
    }

    if (slots[0].status !== 'available') {
      return res.status(409).json({ error: 'Slot is no longer available.' });
    }

    // Check if student already has a booking for this slot
    const { rows: existingBooking } = await pool.query(
      "SELECT id FROM bookings WHERE student_id = $1 AND slot_id = $2 AND payment_status != 'failed'",
      [student_id, slot_id]
    );

    if (existingBooking.length > 0) {
      return res.status(409).json({ error: 'You already have a booking for this slot.' });
    }

    // Mark slot as booked
    await pool.query("UPDATE slots SET status = 'booked' WHERE id = $1", [slot_id]);

    // Create booking
    const { rows: booking } = await pool.query(
      "INSERT INTO bookings (student_id, slot_id, payment_status) VALUES ($1, $2, 'pending') RETURNING *",
      [student_id, slot_id]
    );

    // Fetch full booking details
    const { rows: fullBooking } = await pool.query(`
      SELECT b.*, s.date, s.start_time, s.end_time, s.status as slot_status,
             ds.name as section_name, ds.location,
             u.name as student_name, u.email as student_email
      FROM bookings b
      JOIN slots s ON s.id = b.slot_id
      JOIN dtp_sections ds ON ds.id = s.section_id
      JOIN users u ON u.id = b.student_id
      WHERE b.id = $1
    `, [booking[0].id]);

    const { saveDB } = require('../config/db');
    saveDB();

    res.status(201).json({ message: 'Booking created successfully', booking: fullBooking[0] });
  } catch (err) {
    console.error('Create booking error:', err);
    res.status(500).json({ error: 'Failed to create booking.' });
  }
};

// Get bookings for the authenticated student
exports.getMyBookings = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT b.*, s.date, s.start_time, s.end_time, s.status as slot_status,
             ds.name as section_name, ds.location,
             p.amount, p.status as pay_status, p.razorpay_payment_id
      FROM bookings b
      JOIN slots s ON s.id = b.slot_id
      JOIN dtp_sections ds ON ds.id = s.section_id
      LEFT JOIN payments p ON p.booking_id = b.id
      WHERE b.student_id = $1
      ORDER BY b.created_at DESC
    `, [req.user.id]);
    res.json(rows);
  } catch (err) {
    console.error('Get bookings error:', err);
    res.status(500).json({ error: 'Failed to fetch bookings.' });
  }
};

// Get all bookings (staff/admin)
exports.getAllBookings = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT b.*, s.date, s.start_time, s.end_time, s.status as slot_status,
             ds.name as section_name, ds.location,
             u.name as student_name, u.email as student_email,
             p.amount, p.status as pay_status
      FROM bookings b
      JOIN slots s ON s.id = b.slot_id
      JOIN dtp_sections ds ON ds.id = s.section_id
      JOIN users u ON u.id = b.student_id
      LEFT JOIN payments p ON p.booking_id = b.id
      ORDER BY b.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error('Get all bookings error:', err);
    res.status(500).json({ error: 'Failed to fetch bookings.' });
  }
};

// Cancel a booking
exports.cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;

    const { rows: bookings } = await pool.query(
      'SELECT * FROM bookings WHERE id = $1',
      [id]
    );

    if (bookings.length === 0) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    const booking = bookings[0];

    // Students can only cancel their own bookings
    if (req.user.role === 'student' && booking.student_id !== req.user.id) {
      return res.status(403).json({ error: 'Cannot cancel another student\'s booking.' });
    }

    // Release the slot
    await pool.query("UPDATE slots SET status = 'available' WHERE id = $1", [booking.slot_id]);
    await pool.query("UPDATE bookings SET payment_status = 'refunded' WHERE id = $1", [id]);

    const { saveDB } = require('../config/db');
    saveDB();

    res.json({ message: 'Booking cancelled successfully.' });
  } catch (err) {
    console.error('Cancel booking error:', err);
    res.status(500).json({ error: 'Failed to cancel booking.' });
  }
};

// Mark slot as done (staff)
exports.markSlotDone = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("UPDATE slots SET status = 'unavailable' WHERE id = $1", [id]);
    const { saveDB } = require('../config/db');
    saveDB();
    res.json({ message: 'Slot marked as done.' });
  } catch (err) {
    console.error('Mark done error:', err);
    res.status(500).json({ error: 'Failed to mark slot.' });
  }
};
