export interface AutismIntakeData {
  // Section 1: Parent / Guardian Information
  parentFullName: string;
  relationshipToChild: string;
  whatsappNumber: string;
  altPhoneNumber?: string;
  emailAddress?: string;
  countryOfResidence: string;
  stateCity: string;
  preferredConsultation: "Physical" | "Online" | "";
  preferredClinicLocation?: string;

  // Section 2: Child's Information
  childFullName: string;
  dateOfBirth: string;
  currentAge: string;
  sex: "Male" | "Female" | "Other" | "";
  currentWeight?: string;
  currentHeight?: string;
  attendsSchool: string; // e.g. "Yes - Special Education" or "No"
  primaryCaregiver: string;

  // Section 3: Diagnosis & Developmental History
  autismDiagnosis: "Yes" | "No" | "Assessment pending" | "";
  diagnosingProfessional?: string;
  supportLevelCommunicated?: string;
  ageFirstNoticedDifferences: string;
  previouslyMeetingMilestones: string;
  lostSkills: "Yes" | "No" | "";
  lostSkillsExplanation?: string;
  otherDiagnosedConditions?: string;

  // Section 4: Current Developmental Profile
  // A. Speech & Communication checkboxes
  speechPatterns: string[];
  speechDetails?: string;

  // B. Social Interaction checkboxes
  socialPatterns: string[];
  socialDetails?: string;

  // C. Behaviour & Sensory Patterns checkboxes
  behaviourPatterns: string[];
  behaviourDetails?: string;

  // Section 5: Medical History & Current Health
  medicalConditions: string[]; // checkboxes
  medicalDetails?: string;
  currentMedications?: string;
  currentSupplements?: string;
  knownAllergies?: string;
  primaryDoctorDetails?: string;

  // Section 6: Nutrition & Daily Routine
  typicalMeals: string;
  preferredFoods: string;
  refusedFoods: string;
  hasSelectiveDiet?: "Yes" | "No" | "";
  selectiveDietExplanation?: string;
  dailyWaterIntake?: string;
  bowelHabits: string;
  sleepRoutine: string;
  screenTimeRoutine: string;

  // Section 7: Previous & Current Interventions
  interventionsReceived: string[]; // checkboxes
  currentInterventionsDetails?: string;
  helpfulInterventions?: string;
  unhelpfulInterventions?: string;
  previousAssessmentsList?: string;

  // Section 8: Parent's Priorities & Goals
  priorityAreas: string[]; // checkboxes
  greatestConcern: string;
  threeMonthGoals: string;
  meaningfulProgressDefinition: string;

  // Section 9: Family Support & Program Participation
  planImplementer: string;
  canParticipateInCoaching: "Yes" | "No" | "";
  preferredReviewTimes: string;
  hasReliableInternet: "Yes" | "No" | "";
  culturalPracticalConsiderations?: string;
  additionalCareNotes?: string;

  // Section 10: Supporting Documents
  selectedDocumentTypes: string[]; // checkboxes
  attachmentsList?: {
    originalName: string;
    savedName: string;
    size: number;
    mimeType: string;
  }[];

  // Section 11 / 12: Program Information & Acknowledgement
  coreHolisticComponents?: string[]; // checkboxes for Core Holistic Section 11
  termsAcknowledged: boolean;
  ackParentFullName: string;
  typedSignature: string;
  signatureDate: string;

  // Program Selection
  selectedProgram?:
    | "Premium Personalized Autism Care Program"
    | "Core Holistic Program"
    | "Cerebral Palsy (CP) Care Program";
  programPackage?: string;

  // Cerebral Palsy (CP) Assessment specific optional fields
  visitDate?: string;
  weightDateWeighed?: string;
  cpDiagnosisStatus?: "Confirmed" | "Suspected" | "Awaiting assessment" | "Unsure" | "";
  cpDiagnosisDetails?: string;
  cpBirthHistory?: string[];
  cpBirthHistoryNotes?: string;
  vaccinationStatus?:
    | "Up to date"
    | "Partially completed"
    | "Delayed / missed"
    | "Not vaccinated"
    | "Unsure"
    | "";
  vaccinationNotes?: string;
  cpIndependentSkills?: string[];
  cpEquipmentNeeded?: string;
  cpCommunicationMethods?: string[];
  cpStiffnessSpasmsPain?: string;
  cpFeedingMethods?: string[];
  cpHealthConcerns?: string[];
  cpSeizureDetails?: string;
  cpHospitalHistory?: string;
  cpCurrentCare?: string;

  // System generated metadata
  intakeId?: string;
  submittedAt?: string;
  submissionDateFormatted?: string;
}

export interface IntakeSubmissionResult {
  success: boolean;
  intakeId?: string;
  downloadToken?: string;
  message: string;
  docxUrl?: string;
  pdfUrl?: string;
  code?: string;
  errors?: Record<string, string>;
}
