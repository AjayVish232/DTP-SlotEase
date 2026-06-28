const pool = require('../config/db');
const crypto = require('crypto');

let Razorpay;
let razorpayInstance;

// Initialize Razorpay if keys are available
const initRazorpay = () => {
  if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
    try {
      Razorpay = require('razorpay');
      razorpayInstance = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
      });
      return true;
    } catch (err) {
      console.log('⚠️  Razorpay not configured, using mock payment flow');
      return false;
    }
  }
  return false;
};

// Create a payment order
exports.createOrder = async (req, res) => {
  try {
    const { booking_id, amount = 50 } = req.body;

    if (!booking_id) {
      return res.status(400).json({ error: 'Booking ID is required.' });
    }

    // Verify booking exists and belongs to user
    const { rows: bookings } = await pool.query(
      'SELECT * FROM bookings WHERE id = $1 AND student_id = $2',
      [booking_id, req.user.id]
    );

    if (bookings.length === 0) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    if (bookings[0].payment_status === 'paid') {
      return res.status(400).json({ error: 'This booking is already paid.' });
    }

    const isRazorpayAvailable = initRazorpay();

    if (isRazorpayAvailable) {
      // Real Razorpay order
      const order = await razorpayInstance.orders.create({
        amount: amount * 100, // Razorpay expects paise
        currency: 'INR',
        receipt: `booking_${booking_id}`,
      });

      // Save payment record
      await pool.query(
        'INSERT INTO payments (booking_id, razorpay_order_id, amount, status) VALUES ($1, $2, $3, $4)',
        [booking_id, order.id, amount, 'pending']
      );

      res.json({
        order_id: order.id,
        amount: order.amount,
        currency: order.currency,
        key_id: process.env.RAZORPAY_KEY_ID,
        mock: false,
      });
    } else {
      // Mock payment order
      const mockOrderId = `mock_order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      await pool.query(
        'INSERT INTO payments (booking_id, razorpay_order_id, amount, status) VALUES ($1, $2, $3, $4)',
        [booking_id, mockOrderId, amount, 'pending']
      );

      res.json({
        order_id: mockOrderId,
        amount: amount * 100,
        currency: 'INR',
        key_id: null,
        mock: true,
      });
    }
    const { saveDB } = require('../config/db');
    saveDB();
  } catch (err) {
    console.error('Create order error:', err);
    res.status(500).json({ error: 'Failed to create payment order.' });
  }
};

// Verify payment
exports.verifyPayment = async (req, res) => {
  try {
    const { order_id, payment_id, signature, mock } = req.body;

    if (!order_id) {
      return res.status(400).json({ error: 'Order ID is required.' });
    }

    // Find the payment record
    const { rows: payments } = await pool.query(
      'SELECT p.*, b.id as booking_id FROM payments p JOIN bookings b ON b.id = p.booking_id WHERE p.razorpay_order_id = $1',
      [order_id]
    );

    if (payments.length === 0) {
      return res.status(404).json({ error: 'Payment not found.' });
    }

    const payment = payments[0];
    let verified = false;

    if (mock) {
      // Mock payment — always succeeds
      verified = true;
    } else if (payment_id && signature) {
      // Verify Razorpay signature
      const expectedSig = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${order_id}|${payment_id}`)
        .digest('hex');

      verified = expectedSig === signature;
    }

    if (verified) {
      const mockPaymentId = payment_id || `mock_pay_${Date.now()}`;

      await pool.query(
        "UPDATE payments SET razorpay_payment_id = $1, status = 'success' WHERE id = $2",
        [mockPaymentId, payment.id]
      );

      await pool.query(
        "UPDATE bookings SET payment_status = 'paid' WHERE id = $1",
        [payment.booking_id]
      );

      res.json({ message: 'Payment verified successfully', verified: true });
    } else {
      await pool.query("UPDATE payments SET status = 'failed' WHERE id = $1", [payment.id]);
      await pool.query("UPDATE bookings SET payment_status = 'failed' WHERE id = $1", [payment.booking_id]);

      // Release the slot back
      const { rows: booking } = await pool.query('SELECT slot_id FROM bookings WHERE id = $1', [payment.booking_id]);
      if (booking.length > 0) {
        await pool.query("UPDATE slots SET status = 'available' WHERE id = $1", [booking[0].slot_id]);
      }

      res.status(400).json({ message: 'Payment verification failed', verified: false });
    }
    const { saveDB } = require('../config/db');
    saveDB();
  } catch (err) {
    console.error('Verify payment error:', err);
    res.status(500).json({ error: 'Payment verification failed.' });
  }
};
