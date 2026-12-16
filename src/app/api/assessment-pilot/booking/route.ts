import { NextRequest, NextResponse } from "next/server";
import { isAssessmentPilotEnabled } from "@/lib/assessment-pilot";
import { readBooking, updateBooking } from "@/lib/assessment-pilot-booking-storage";

export const dynamic = "force-dynamic";

function enabled() {
  return isAssessmentPilotEnabled(process.env.NODE_ENV, process.env.RIDOH_ASSESSMENT_PILOT);
}

export async function GET() {
  if (!enabled()) return new NextResponse(null, { status: 404 });
  try {
    return NextResponse.json(await readBooking(process.env.RIDOH_ASSESSMENT_PILOT_DIR));
  } catch {
    return NextResponse.json({ error: "Local booking is unavailable." }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  if (!enabled()) return new NextResponse(null, { status: 404 });
  const body = await req.json().catch(() => null);
  if (!body || !Number.isSafeInteger(body.version) || body.version < 0 ||
      !["confirm", "reschedule", "cancel"].includes(body.action) ||
      (body.action !== "cancel" && typeof body.slotId !== "string")) {
    return NextResponse.json({ error: "Invalid booking request." }, { status: 400 });
  }
  try {
    const result = await updateBooking(
      process.env.RIDOH_ASSESSMENT_PILOT_DIR,
      { action: body.action, version: body.version, slotId: body.action === "cancel" ? undefined : body.slotId },
      process.env.RIDOH_ASSESSMENT_PILOT_FAKE_CALENDAR_FAIL === "true",
    );
    const status = result.outcome === "calendar-failed" ? 503 :
      result.outcome === "unavailable" || result.outcome === "stale" ? 409 : 200;
    return NextResponse.json(result, { status });
  } catch {
    return NextResponse.json({ error: "Local booking could not be updated." }, { status: 503 });
  }
}
