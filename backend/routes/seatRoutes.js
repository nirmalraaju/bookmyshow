const express = require("express");
const { v4: uuidv4 } = require("uuid");
const Seat = require("../models/Seat");
const redisClient = require("../redisClient");

const router = express.Router();

/** SEED SHOW */
router.post("/seed", async (req, res) => {
  const showId = uuidv4();
  const seats = [];

  for (let i = 1; i <= 30; i++) {
    seats.push({
      showId,
      seatId: `A${i}`,
      status: "AVAILABLE"
    });
  }

  await Seat.insertMany(seats);
  res.json({ showId });
});

/** GET SEATS */
router.get("/:showId", async (req, res) => {
  const seats = await Seat.find({ showId: req.params.showId });
  res.json(seats);
});

/** HOLD SEAT */
router.post("/hold", async (req, res) => {
  const { showId, seatId, user } = req.body;

  const bookingId = uuidv4();
  const redisKey = `show:${showId}:seat:${seatId}`;

  const lock = await redisClient.set(redisKey, bookingId, {
    NX: true,
    EX: 60
  });

  if (!lock) {
    return res.status(409).json({ message: "Seat already held" });
  }

  const seat = await Seat.findOneAndUpdate(
    { showId, seatId, status: "AVAILABLE" },
    {
      status: "HELD",
      bookingId,
      heldBy: user,
      holdExpiresAt: new Date(Date.now() + 60000)
    },
    { new: true }
  );

  if (!seat) {
    await redisClient.del(redisKey);
    return res.status(409).json({ message: "Seat unavailable" });
  }

  // 🔥 EMIT SOCKET EVENT
  const io = req.app.get("io");
  io.emit("seat_update", showId);

  res.json({ bookingId, seat });
});

/** CONFIRM BOOKING */
router.post("/confirm", async (req, res) => {
  const { showId, seatId, bookingId, user } = req.body;

  const seat = await Seat.findOne({
    showId,
    seatId,
    bookingId,
    status: "HELD"
  });

  if (!seat) {
    return res.status(403).json({ message: "Hold expired" });
  }

  seat.status = "BOOKED";
  seat.bookedBy = user;
  seat.bookedAt = new Date();
  seat.holdExpiresAt = null;
  await seat.save();

  await redisClient.del(`show:${showId}:seat:${seatId}`);

  // 🔥 EMIT SOCKET EVENT
  const io = req.app.get("io");
  io.emit("seat_update", showId);

  res.json({ seat });
});

/** CANCEL HOLD */
router.post("/cancel", async (req, res) => {
  const { showId, seatId } = req.body;

  await redisClient.del(`show:${showId}:seat:${seatId}`);

  await Seat.findOneAndUpdate(
    { showId, seatId },
    {
      status: "AVAILABLE",
      bookingId: null,
      heldBy: null,
      holdExpiresAt: null
    }
  );

  // 🔥 EMIT SOCKET EVENT
  const io = req.app.get("io");
  io.emit("seat_update", showId);

  res.json({ message: "Hold cancelled" });
});

module.exports = router;
