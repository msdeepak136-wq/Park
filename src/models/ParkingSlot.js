const mongoose = require('mongoose');

const parkingSlotSchema = new mongoose.Schema(
  {
    // Slot ID is the automatic MongoDB "_id" field.
    slotNumber: {
      type: String,
      required: [true, 'slotNumber is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: 20
    },
    vehicleType: {
      type: String,
      enum: ['Car', 'Bike', 'Any'],
      default: 'Any'
    },
    status: {
      type: String,
      enum: ['Available', 'Booked'],
      default: 'Available'
    },
    bookedBy: { type: String, default: null },
    vehicleNumber: { type: String, default: null },
    bookingTime: { type: Date, default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model('ParkingSlot', parkingSlotSchema);
