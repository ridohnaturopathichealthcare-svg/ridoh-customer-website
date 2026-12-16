export const bookingSlots = [
  { id: "slot-1", startsAt: "2030-01-14T09:00:00Z", label: "14 January 2030, 10:00 WAT" },
  { id: "slot-2", startsAt: "2030-01-14T13:00:00Z", label: "14 January 2030, 14:00 WAT" },
  { id: "slot-3", startsAt: "2030-01-15T09:00:00Z", label: "15 January 2030, 10:00 WAT" },
];

export const assignedDoctor = "Dr. Sample";

export type BookingCommand = {
  action: "confirm" | "reschedule" | "cancel";
  version: number;
  slotId?: string;
};

export type BookingSnapshot = {
  version: number;
  available: typeof bookingSlots;
  appointment: {
    slotId: string;
    label: string;
    calendarEvent: { id: string; title: string; startsAt: string };
    confirmation: { id: string; text: string };
    reminders: string[];
  } | null;
};

export type BookingResult = {
  snapshot: BookingSnapshot;
  outcome: "updated" | "replayed" | "unavailable" | "stale" | "calendar-failed";
};
