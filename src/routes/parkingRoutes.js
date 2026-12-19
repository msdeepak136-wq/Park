const express = require('express');
const controller = require('../controllers/parkingController');

const router = express.Router();

router.post('/slots', controller.createSlot);
router.get('/slots', controller.getAllSlots);
router.get('/slots/:id', controller.getSlotById);
router.put('/slots/:id', controller.updateSlot);
router.delete('/slots/:id', controller.deleteSlot);
router.post('/slots/:id/book', controller.bookSlot);
router.post('/slots/:id/release', controller.releaseSlot);

module.exports = router;
