"use client";

import { useRef, useState } from "react";
import { submitPilotFixture } from "@/lib/assessment-pilot";
import { assignedDoctor, bookingSlots } from "@/lib/assessment-pilot-booking";
import type { BookingCommand, BookingResult, BookingSnapshot } from "@/lib/assessment-pilot-booking";

const bookingUrl = "/api/assessment-pilot/booking";
const agreedSlot = bookingSlots[0];

export default function AssessmentPilot({ enabled }: { enabled: boolean }) {
  const [pilotCase, setPilotCase] = useState<ReturnType<typeof submitPilotFixture>>(null);
  const [booking, setBooking] = useState<BookingSnapshot>();
  const [slotId, setSlotId] = useState("");
  const [useAgreedTime, setUseAgreedTime] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  async function requestBooking(action?: BookingCommand["action"]) {
    if (inFlight.current || (action && !booking)) return;
    inFlight.current = true;
    setBusy(true);
    setMessage("");
    try {
      if (!action || !booking) {
        const response = await fetch(bookingUrl, { cache: "no-store" });
        if (!response.ok) throw new Error();
        setBooking(await response.json());
        return;
      }
      const response = await fetch(bookingUrl, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action,
          version: booking.version,
          slotId: useAgreedTime ? agreedSlot.id : slotId,
        }),
      });
      const result: BookingResult = await response.json();
      if (!result.snapshot) throw new Error();
      setBooking(result.snapshot);
      setSlotId("");
      setUseAgreedTime(false);
      if (result.outcome === "calendar-failed") {
        setMessage("The fake calendar failed. Your appointment was not changed.");
      } else if (result.outcome === "unavailable") {
        setMessage("That time is unavailable. Choose one of the available alternatives.");
      } else if (result.outcome === "stale") {
        setMessage("The booking changed. Review the current appointment and available times.");
      } else if (action === "cancel") {
        setMessage("Demo appointment cancelled. Reminders cleared.");
      }
    } catch {
      setMessage("Local booking is unavailable. Try again.");
    } finally {
      setBusy(false);
      inFlight.current = false;
    }
  }

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-8">
      <h1 className="text-2xl font-bold">Local assessment pilot</h1>
      <p>This demo uses one fictional assessment and a local fake calendar.</p>
      <button type="button" disabled={busy} className="rounded bg-slate-900 px-4 py-2 text-white"
        onClick={() => {
          setPilotCase((current) => submitPilotFixture(enabled, current));
          void requestBooking();
        }}>
        Submit fictional assessment
      </button>
      {pilotCase && (
        <>
          <section aria-labelledby="queue-heading">
            <h2 id="queue-heading" className="text-lg font-semibold">Staff queue</h2>
            <p>{pilotCase.queueEntry.reference} · {booking?.appointment ? "Demo appointment booked" : pilotCase.queueEntry.status}</p>
          </section>
          <section aria-labelledby="appointment-heading" className="space-y-3">
            <h2 id="appointment-heading" className="text-lg font-semibold">Family appointment</h2>
            <p role="status">{message}</p>
            {booking && (
              <>
                {booking.appointment && (
                  <>
                    <p>Current appointment · {booking.appointment.label}</p>
                    <p>Fake Calendar preview · {booking.appointment.calendarEvent.title} · {booking.appointment.label}</p>
                    <p>Fake email preview · {booking.appointment.confirmation.text}</p>
                    <p>Reminders · {booking.appointment.reminders.join(", ")} (UTC)</p>
                    <button type="button" disabled={busy} className="underline" onClick={() => void requestBooking("cancel")}>
                      Cancel demo appointment
                    </button>
                  </>
                )}
                <form className="space-y-3" onSubmit={(event) => {
                  event.preventDefault();
                  void requestBooking(booking.appointment ? "reschedule" : "confirm");
                }}>
                  {!booking.appointment && (
                    <label className="block">
                      <input type="checkbox" checked={useAgreedTime}
                        onChange={(event) => setUseAgreedTime(event.target.checked)} />
                      {" "}Use the agreed time ({agreedSlot.label})
                    </label>
                  )}
                  {!useAgreedTime && (
                    <>
                      <label className="block" htmlFor="pilot-slot">Choose an available time</label>
                      <select className="block max-w-full rounded border p-2" id="pilot-slot" value={slotId}
                        onChange={(event) => setSlotId(event.target.value)} required>
                        <option value="">Choose a time</option>
                        {booking.available.map((slot) => <option key={slot.id} value={slot.id}>{slot.label}</option>)}
                      </select>
                    </>
                  )}
                  <button type="submit" disabled={busy} className="rounded bg-slate-900 px-4 py-2 text-white">
                    {booking.appointment ? "Reschedule demo appointment" : "Confirm demo appointment"}
                  </button>
                </form>
              </>
            )}
          </section>
          <section aria-labelledby="brief-heading">
            <h2 id="brief-heading" className="text-lg font-semibold">Doctor’s brief · {pilotCase.brief.status}</h2>
            <p>Assigned doctor · {assignedDoctor}</p>
            <p>Appointment · {booking?.appointment?.label ?? "Awaiting confirmation"}</p>
            <p>{pilotCase.brief.participant}</p>
            <p>{pilotCase.brief.caregiverReport}</p>
            <p>{pilotCase.brief.caregiverGoal}</p>
          </section>
        </>
      )}
    </main>
  );
}
