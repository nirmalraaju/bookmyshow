import { useEffect, useState } from "react";
import axios from "axios";
import { io } from "socket.io-client";
import "./App.css";

const API = "http://localhost:5000";

// 🔥 SOCKET (OUTSIDE COMPONENT)
const socket = io("http://localhost:5000");

export default function App() {
  const [showId, setShowId] = useState("");
  const [searchShowId, setSearchShowId] = useState("");
  const [seats, setSeats] = useState([]);
  const [seatId, setSeatId] = useState("");
  const [name, setName] = useState("");
  const [status, setStatus] = useState("—");
  const [bookingId, setBookingId] = useState(null);
  const [snapshot, setSnapshot] = useState(null);

  /* FETCH SEATS */
  const fetchSeats = async () => {
    if (!showId) return;
    const res = await axios.get(`${API}/seats/${showId}`);
    setSeats(res.data);
  };

  /* SOCKET LISTENER */
  useEffect(() => {
    if (!showId) return;

    fetchSeats();

    socket.on("seat_update", (updatedShowId) => {
      if (updatedShowId === showId) {
        fetchSeats();
      }
    });

    return () => socket.off("seat_update");
  }, [showId]);

  /* SEED SHOW */
  const seedShow = async () => {
    const res = await axios.post(`${API}/seats/seed`);
    setShowId(res.data.showId);
    setSearchShowId(res.data.showId);
    setStatus("New show created");
    setBookingId(null);
    setSnapshot(null);
  };

  /* VIEW SHOW */
  const viewShow = async () => {
    const res = await axios.get(`${API}/seats/${searchShowId}`);
    setShowId(searchShowId);
    setSeats(res.data);
    setStatus("Show loaded");
  };

  /* HOLD */
  const holdSeat = async () => {
    const res = await axios.post(`${API}/seats/hold`, {
      showId,
      seatId,
      user: name
    });

    setBookingId(res.data.bookingId);
    setSnapshot(res.data.seat);
    setStatus("Seat held");
  };

  /* CONFIRM */
  const confirmBooking = async () => {
    const res = await axios.post(`${API}/seats/confirm`, {
      showId,
      seatId,
      bookingId,
      user: name
    });

    setSnapshot(res.data.seat);
    setStatus("Seat booked");
  };

  /* CANCEL */
  const cancelHold = async () => {
    await axios.post(`${API}/seats/cancel`, { showId, seatId });
    setBookingId(null);
    setSnapshot(null);
    setStatus("Hold cancelled");
  };

  return (
    <div className="app">
      <h1>Book My Show</h1>

      <button onClick={seedShow}>Seed Show</button>

      <div className="controls">
        <input
          placeholder="Paste Show ID"
          value={searchShowId}
          onChange={e => setSearchShowId(e.target.value)}
        />
        <button onClick={viewShow}>View Show</button>
      </div>

      <p>Status: {status}</p>

      <select value={seatId} onChange={e => setSeatId(e.target.value)}>
        <option value="">Select Seat</option>
        {seats.map(s => (
          <option key={s.seatId} value={s.seatId} disabled={s.status !== "AVAILABLE"}>
            {s.seatId} ({s.status})
          </option>
        ))}
      </select>

      <input
        placeholder="Name"
        value={name}
        onChange={e => setName(e.target.value)}
      />

      <div>
        <button onClick={holdSeat}>Checkout</button>
        <button onClick={confirmBooking} disabled={!bookingId}>Confirm</button>
        <button onClick={cancelHold} disabled={!bookingId}>Cancel</button>
      </div>

      <div className="seat-grid">
        {seats.map(s => (
          <div
            key={s.seatId}
            className={`seat ${
              s.status === "AVAILABLE"
                ? "available"
                : s.status === "HELD"
                ? "held"
                : "booked"
            }`}
          >
            {s.seatId}
          </div>
        ))}
      </div>
    </div>
  );
}
