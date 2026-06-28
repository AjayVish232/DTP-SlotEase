const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { authenticate, authorize } = require('../middleware/auth');

// Student routes
router.post('/', authenticate, authorize('student'), bookingController.createBooking);
router.get('/my', authenticate, bookingController.getMyBookings);
router.patch('/:id/cancel', authenticate, bookingController.cancelBooking);

// Staff/Admin routes
router.get('/all', authenticate, authorize('staff', 'admin'), bookingController.getAllBookings);
router.patch('/:id/done', authenticate, authorize('staff', 'admin'), bookingController.markSlotDone);

module.exports = router;
