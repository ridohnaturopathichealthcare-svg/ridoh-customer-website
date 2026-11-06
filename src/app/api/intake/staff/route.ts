import { NextRequest, NextResponse } from "next/server";
import {
  listIntakesForStaff,
  getIntakeRecord,
} from "@/lib/autism-intake-storage";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const token =
      searchParams.get("token") || req.headers.get("x-staff-token");
    const id = searchParams.get("id");

    const staffSecret =
      process.env.STAFF_INTAKE_TOKEN || "RIDOH-STAFF-SECURE-2026";

    if (!token || token !== staffSecret) {
      return NextResponse.json(
        { success: false, message: "Unauthorized staff access." },
        { status: 401 }
      );
    }

    if (id) {
      const sanitizedId = id.replace(/[^A-Za-z0-9_-]/g, "");
      const record = getIntakeRecord(sanitizedId);

      if (!record) {
        return NextResponse.json(
          { success: false, message: "Intake record not found." },
          { status: 404 }
        );
      }

      return NextResponse.json({
        success: true,
        intakeId: sanitizedId,
        createdAt: record.createdAt,
        data: record.data,
        downloads: {
          docx: `/api/intake/download?id=${sanitizedId}&token=${token}&format=docx`,
          pdf: `/api/intake/download?id=${sanitizedId}&token=${token}&format=pdf`,
          attachments: (record.data.attachmentsList || []).map((att) => ({
            name: att.originalName,
            size: att.size,
            url: `/api/intake/download?id=${sanitizedId}&token=${token}&format=attachment&file=${encodeURIComponent(
              att.savedName
            )}`,
          })),
        },
      });
    }

    // List all
    const allIntakes = listIntakesForStaff();
    return NextResponse.json({
      success: true,
      count: allIntakes.length,
      intakes: allIntakes,
    });
  } catch (err: any) {
    console.error("Staff API error:", err);
    return NextResponse.json(
      { success: false, message: "Server error occurred." },
      { status: 500 }
    );
  }
}
