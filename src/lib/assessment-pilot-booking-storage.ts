import { randomUUID } from "node:crypto";
import { link, mkdir, readFile, readdir, unlink, writeFile } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import { bookingSlots } from "./assessment-pilot-booking";
import type { BookingCommand, BookingResult, BookingSnapshot } from "./assessment-pilot-booking";

type Revision = {
  version: number;
  appointment: BookingSnapshot["appointment"];
  command?: BookingCommand;
};

function localBookingDirectory(root: string | undefined): string {
  if (!root || !isAbsolute(root) || /^[\\/]{2}/.test(root)) {
    throw new Error("A local absolute pilot storage directory is required.");
  }
  return join(root, "booking");
}

async function readRevision(directory: string): Promise<Revision> {
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const files = await readdir(directory);
  const version = Math.max(0, ...files.flatMap((file) => /^\d+\.json$/.test(file) ? [Number(file.slice(0, -5))] : []));
  if (!version) return { version, appointment: null };
  return JSON.parse(await readFile(join(directory, `${version}.json`), "utf8"));
}

function snapshot(revision: Revision): BookingSnapshot {
  return {
    version: revision.version,
    appointment: revision.appointment,
    // The fixture calendar has an existing reservation at slot 3.
    available: bookingSlots.filter(({ id }) => id !== "slot-3" && id !== revision.appointment?.slotId),
  };
}

export async function readBooking(root: string | undefined): Promise<BookingSnapshot> {
  return snapshot(await readRevision(localBookingDirectory(root)));
}

export async function updateBooking(
  root: string | undefined,
  command: BookingCommand,
  fakeCalendarFails = false,
): Promise<BookingResult> {
  const directory = localBookingDirectory(root);

  for (;;) {
    const current = await readRevision(directory);
    const view = snapshot(current);
    const previous = current.command;
    if (previous && previous.version === command.version &&
        previous.action === command.action && previous.slotId === command.slotId) {
      return { snapshot: view, outcome: "replayed" };
    }
    if (view.version !== command.version || (command.action === "confirm") === Boolean(view.appointment)) {
      return { snapshot: view, outcome: "stale" };
    }

    const slot = view.available.find(({ id }) => id === command.slotId);
    if (command.action !== "cancel" && !slot) return { snapshot: view, outcome: "unavailable" };
    if (fakeCalendarFails) return { snapshot: view, outcome: "calendar-failed" };

    const version = view.version + 1;
    const appointment = command.action === "cancel" || !slot ? null : {
      slotId: slot.id,
      label: slot.label,
      calendarEvent: {
        id: current.appointment?.calendarEvent.id ?? `fake-event-${version}`,
        title: "RIDOH appointment",
        startsAt: slot.startsAt,
      },
      confirmation: {
        id: `fake-confirmation-${version}`,
        text: `Appointment ${command.action === "confirm" ? "confirmed" : "rescheduled"} for ${slot.label}.`,
      },
      reminders: [24, 1].map((hours) => new Date(Date.parse(slot.startsAt) - hours * 3600000).toISOString()),
    };
    const next: Revision = { version, appointment, command };

    // Publish the reservation, fake event, preview and reminders in one immutable revision.
    // A competing writer of the same revision loses the link and rechecks the latest state.
    const temporary = join(directory, `.${randomUUID()}.tmp`);
    await writeFile(temporary, JSON.stringify(next), { flag: "wx", mode: 0o600 });
    try {
      await link(temporary, join(directory, `${version}.json`));
      return { snapshot: snapshot(next), outcome: "updated" };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    } finally {
      await unlink(temporary);
    }
  }
}
