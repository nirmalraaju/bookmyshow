const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema({
  seatId: String,
  user: String,
  status: String
});

module.exports = mongoose.model("Booking", bookingSchema);
