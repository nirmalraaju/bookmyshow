const express = require("express");
const http = require("http");
const cors = require("cors");
const mongoose = require("mongoose");
const seatRoutes = require("./routes/seatRoutes");

const app = express();
app.use(cors());
app.use(express.json());

/* ======================
   MONGODB CONNECTION
====================== */
mongoose
  .connect("mongodb://127.0.0.1:27017/bookmyshow", {
    serverSelectionTimeoutMS: 5000
  })
  .then(() => {
    console.log("✅ MongoDB connected");
  })
  .catch((err) => {
    console.error("❌ MongoDB error:", err);
  });

/* ======================
   HTTP + SOCKET SERVER
====================== */
const server = http.createServer(app);

const { Server } = require("socket.io");
const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

// Make io accessible inside routes
app.set("io", io);

io.on("connection", (socket) => {
  console.log("🔌 Client connected:", socket.id);
});

/* ======================
   ROUTES
====================== */
app.use("/seats", seatRoutes);

/* ======================
   START SERVER
====================== */
server.listen(5000, () => {
  console.log("🚀 Server running on port 5000");
});
