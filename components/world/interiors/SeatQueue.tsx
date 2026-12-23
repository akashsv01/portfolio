"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";

const requests = Array.from({ length: 50 }, (_, i) => i + 1);

/** A deterministic explanation of the queue policy. No live registrations. */
export function SeatQueue({ story = false }: { story?: boolean }) {
  const Heading = story ? "h2" : "h3";
  const [promotions, setPromotions] = useState(0);
  const [capacity, setCapacity] = useState(1);
  const last = promotions + capacity;
  const full = last === requests.length;
  return (
    <section className="seatQueue" aria-label="Waitlist simulation">
      <Heading>Who gets the next seat?</Heading>
      <p>
        Try a simulation of 50 requests in arrival order. Cancel a booking or
        open another seat.
      </p>
      <div className="ticketGrid" aria-hidden="true">
        {requests.map((n) => (
          <span
            key={n}
            data-seat={
              n <= promotions ? "left" : n <= last ? "booked" : "waiting"
            }
          >
            {n}
          </span>
        ))}
      </div>
      <p role="status" aria-atomic="true">
        {capacity} confirmed · {50 - last} waiting · {promotions} canceled.{" "}
        {full
          ? "The waitlist is empty."
          : "Next in line is #" + (last + 1) + "."}
      </p>
      <div>
        <button disabled={full} onClick={() => setPromotions((p) => p + 1)}>
          Cancel #{promotions + 1}
        </button>
        <button disabled={full} onClick={() => setCapacity((c) => c + 1)}>
          Add a seat
        </button>
        <button
          onClick={() => {
            setPromotions(0);
            setCapacity(1);
          }}
        >
          <RotateCcw size={15} aria-hidden="true" /> Reset
        </button>
      </div>
    </section>
  );
}
