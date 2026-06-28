const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');

// All admin routes require admin role
router.use(authenticate, authorize('admin'));

router.get('/analytics', adminController.getAnalytics);
router.get('/users', adminController.getUsers);
router.post('/sections', adminController.addSection);
router.delete('/sections/:id', adminController.deleteSection);
router.post('/slots', adminController.addSlots);
router.patch('/slots/:id', adminController.toggleSlot);

module.exports = router;
