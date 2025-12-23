const mongoose = require("mongoose");

const seatSchema = new mongoose.Schema({
  showId: { type: String, required: true },
  seatId: { type: String, required: true },
  status: {
    type: String,
    enum: ["AVAILABLE", "HELD", "BOOKED"],
    default: "AVAILABLE"
  },
  bookingId: String,
  heldBy: String,
  bookedBy: String,
  bookedAt: Date,
  holdExpiresAt: Date
});

// 🚫 Prevent duplicate seats per show
seatSchema.index({ showId: 1, seatId: 1 }, { unique: true });

module.exports = mongoose.model("Seat", seatSchema);
