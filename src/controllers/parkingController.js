const mongoose = require('mongoose');
const ParkingSlot = require('../models/ParkingSlot');

const VEHICLE_TYPES = ['Car', 'Bike', 'Any'];
const BOOKABLE_TYPES = ['Car', 'Bike'];
const VEHICLE_NUMBER_REGEX = /^[A-Z0-9][A-Z0-9 -]{3,14}$/;

// ---------- small helpers ----------
const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

// Matches "car", "CAR", "Car" and returns the proper form ("Car"), or null.
function normalizeVehicleType(value, allowed) {
  if (!isNonEmptyString(value)) return null;
  const lower = value.trim().toLowerCase();
  return allowed.find((type) => type.toLowerCase() === lower) || null;
}

function checkId(id, res) {
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({ success: false, message: 'Invalid slot ID format' });
    return false;
  }
  return true;
}

const notFound = (res) => res.status(404).json({ success: false, message: 'Parking slot not found' });

// ---------- 1. Create ----------
exports.createSlot = async (req, res, next) => {
  try {
    const { slotNumber, vehicleType } = req.body || {};

    if (!isNonEmptyString(slotNumber)) {
      return res.status(400).json({ success: false, message: 'slotNumber is required' });
    }

    let type = 'Any';
    if (vehicleType !== undefined) {
      type = normalizeVehicleType(vehicleType, VEHICLE_TYPES);
      if (!type) {
        return res.status(400).json({ success: false, message: 'vehicleType must be Car, Bike or Any' });
      }
    }

    const number = slotNumber.trim().toUpperCase();
    if (await ParkingSlot.exists({ slotNumber: number })) {
      return res.status(409).json({ success: false, message: `Slot ${number} already exists` });
    }

    const slot = await ParkingSlot.create({ slotNumber: number, vehicleType: type });
    res.status(201).json({ success: true, message: 'Parking slot created', data: slot });
  } catch (error) {
    next(error);
  }
};

// ---------- 2. Get all (optional filters: ?status=Available&vehicleType=Car) ----------
exports.getAllSlots = async (req, res, next) => {
  try {
    const filter = {};

    if (req.query.status !== undefined) {
      const status = normalizeVehicleType(req.query.status, ['Available', 'Booked']);
      if (!status) {
        return res.status(400).json({ success: false, message: 'status must be Available or Booked' });
      }
      filter.status = status;
    }

    if (req.query.vehicleType !== undefined) {
      const type = normalizeVehicleType(req.query.vehicleType, VEHICLE_TYPES);
      if (!type) {
        return res.status(400).json({ success: false, message: 'vehicleType must be Car, Bike or Any' });
      }
      filter.vehicleType = type;
    }

    const slots = await ParkingSlot.find(filter).sort({ slotNumber: 1 });
    res.status(200).json({ success: true, count: slots.length, data: slots });
  } catch (error) {
    next(error);
  }
};

// ---------- 3. Get by ID ----------
exports.getSlotById = async (req, res, next) => {
  try {
    if (!checkId(req.params.id, res)) return;
    const slot = await ParkingSlot.findById(req.params.id);
    if (!slot) return notFound(res);
    res.status(200).json({ success: true, data: slot });
  } catch (error) {
    next(error);
  }
};

// ---------- 4. Update (slotNumber and/or vehicleType only) ----------
exports.updateSlot = async (req, res, next) => {
  try {
    if (!checkId(req.params.id, res)) return;

    const { slotNumber, vehicleType } = req.body || {};
    const changes = {};

    if (slotNumber === undefined && vehicleType === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Provide slotNumber and/or vehicleType to update'
      });
    }

    const slot = await ParkingSlot.findById(req.params.id);
    if (!slot) return notFound(res);

    if (slotNumber !== undefined) {
      if (!isNonEmptyString(slotNumber)) {
        return res.status(400).json({ success: false, message: 'slotNumber cannot be empty' });
      }
      const number = slotNumber.trim().toUpperCase();
      const duplicate = await ParkingSlot.exists({ slotNumber: number, _id: { $ne: slot._id } });
      if (duplicate) {
        return res.status(409).json({ success: false, message: `Slot ${number} already exists` });
      }
      changes.slotNumber = number;
    }

    if (vehicleType !== undefined) {
      const type = normalizeVehicleType(vehicleType, VEHICLE_TYPES);
      if (!type) {
        return res.status(400).json({ success: false, message: 'vehicleType must be Car, Bike or Any' });
      }
      if (slot.status === 'Booked' && type !== slot.vehicleType) {
        return res.status(409).json({
          success: false,
          message: 'Cannot change vehicle type of a booked slot. Release it first.'
        });
      }
      changes.vehicleType = type;
    }

    Object.assign(slot, changes);
    await slot.save();
    res.status(200).json({ success: true, message: 'Parking slot updated', data: slot });
  } catch (error) {
    next(error);
  }
};

// ---------- 5. Delete (booked slots cannot be deleted) ----------
exports.deleteSlot = async (req, res, next) => {
  try {
    if (!checkId(req.params.id, res)) return;

    // Atomic: only deletes the slot if it is still Available.
    const deleted = await ParkingSlot.findOneAndDelete({ _id: req.params.id, status: 'Available' });
    if (deleted) {
      return res.status(200).json({ success: true, message: 'Parking slot deleted', data: deleted });
    }

    const exists = await ParkingSlot.exists({ _id: req.params.id });
    if (!exists) return notFound(res);
    res.status(409).json({
      success: false,
      message: 'Cannot delete a booked slot. Release it first.'
    });
  } catch (error) {
    next(error);
  }
};

// ---------- 6. Book ----------
exports.bookSlot = async (req, res, next) => {
  try {
    if (!checkId(req.params.id, res)) return;

    const { bookedBy, vehicleNumber, vehicleType } = req.body || {};

    if (!isNonEmptyString(bookedBy)) {
      return res.status(400).json({ success: false, message: 'bookedBy (person name) is required' });
    }
    if (!isNonEmptyString(vehicleNumber)) {
      return res.status(400).json({ success: false, message: 'vehicleNumber is required' });
    }
    const regNumber = vehicleNumber.trim().toUpperCase();
    if (!VEHICLE_NUMBER_REGEX.test(regNumber)) {
      return res.status(400).json({
        success: false,
        message: 'vehicleNumber must be 4-15 characters (letters, numbers, space or hyphen), e.g. KA09AB1234'
      });
    }

    let bookingType = null;
    if (vehicleType !== undefined) {
      bookingType = normalizeVehicleType(vehicleType, BOOKABLE_TYPES);
      if (!bookingType) {
        return res.status(400).json({ success: false, message: 'vehicleType must be Car or Bike' });
      }
    }

    const slot = await ParkingSlot.findById(req.params.id);
    if (!slot) return notFound(res);

    if (slot.status === 'Booked') {
      return res.status(409).json({ success: false, message: 'Slot is already booked' });
    }

    if (bookingType && slot.vehicleType !== 'Any' && slot.vehicleType !== bookingType) {
      return res.status(400).json({
        success: false,
        message: `This slot is only for ${slot.vehicleType} vehicles`
      });
    }

    // Atomic: succeeds only if nobody else booked the slot in the meantime.
    const booked = await ParkingSlot.findOneAndUpdate(
      { _id: slot._id, status: 'Available' },
      {
        $set: {
          status: 'Booked',
          bookedBy: bookedBy.trim(),
          vehicleNumber: regNumber,
          bookingTime: new Date()
        }
      },
      { new: true }
    );

    if (!booked) {
      return res.status(409).json({ success: false, message: 'Slot is already booked' });
    }
    res.status(200).json({ success: true, message: 'Parking slot booked', data: booked });
  } catch (error) {
    next(error);
  }
};

// ---------- 7. Release ----------
exports.releaseSlot = async (req, res, next) => {
  try {
    if (!checkId(req.params.id, res)) return;

    const released = await ParkingSlot.findOneAndUpdate(
      { _id: req.params.id, status: 'Booked' },
      { $set: { status: 'Available', bookedBy: null, vehicleNumber: null, bookingTime: null } },
      { new: true }
    );
    if (released) {
      return res.status(200).json({ success: true, message: 'Parking slot released', data: released });
    }

    const exists = await ParkingSlot.exists({ _id: req.params.id });
    if (!exists) return notFound(res);
    res.status(409).json({ success: false, message: 'Slot is not booked, nothing to release' });
  } catch (error) {
    next(error);
  }
};
