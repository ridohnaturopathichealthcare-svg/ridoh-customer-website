const fictionalAssessment = {
  reference: "PILOT-001",
  participant: "Sample Child",
  caregiverReport: "The caregiver reports that changes in routine are difficult.",
  caregiverGoal: "Discuss ways to support transitions at home and school.",
};

export type PilotCase = {
  brief: {
    status: "Draft";
    participant: string;
    caregiverReport: string;
    caregiverGoal: string;
  };
  queueEntry: {
    reference: string;
    status: "Awaiting review";
  };
};

export function isAssessmentPilotEnabled(environment: string | undefined, flag: string | undefined) {
  return environment === "development" && flag === "true";
}

export function createPilotCase(reference: string): PilotCase {
  return {
    brief: {
      status: "Draft",
      participant: fictionalAssessment.participant,
      caregiverReport: fictionalAssessment.caregiverReport,
      caregiverGoal: fictionalAssessment.caregiverGoal,
    },
    queueEntry: { reference, status: "Awaiting review" },
  };
}

export function submitPilotFixture(enabled: boolean, current: PilotCase | null): PilotCase | null {
  return enabled ? current ?? createPilotCase(fictionalAssessment.reference) : current;
}
