import { notFound } from "next/navigation";
import { isAssessmentPilotEnabled } from "@/lib/assessment-pilot";
import AssessmentPilot from "./AssessmentPilot";

export const dynamic = "force-dynamic";

export default function AssessmentPilotPage() {
  const enabled = isAssessmentPilotEnabled(process.env.NODE_ENV, process.env.RIDOH_ASSESSMENT_PILOT);
  if (!enabled) notFound();

  return <AssessmentPilot enabled={enabled} />;
}
