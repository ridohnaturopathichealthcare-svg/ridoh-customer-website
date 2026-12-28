import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
  ShadingType,
} from "docx";
import { AutismIntakeData } from "./autism-intake-types";
import {
  OFFICIAL_CLINIC_NAME,
  OFFICIAL_CLINIC_ADDRESS,
  OFFICIAL_CLINIC_PHONE,
  OFFICIAL_CLINIC_WEBSITE,
} from "./clinic-info";

function field(label: string, value?: string): Paragraph {
  return new Paragraph({
    spacing: { after: 120, before: 60 },
    children: [
      new TextRun({
        text: label + ": ",
        bold: true,
        size: 20, // 10pt
        color: "163459",
      }),
      new TextRun({
        text: value && value.trim().length > 0 ? value.trim() : "Not applicable",
        size: 20,
        color: "1a202c",
      }),
    ],
  });
}

function longField(label: string, value?: string): Paragraph[] {
  return [
    new Paragraph({
      spacing: { before: 80, after: 40 },
      children: [
        new TextRun({
          text: label + ":",
          bold: true,
          size: 20,
          color: "163459",
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 140 },
      indent: { left: 240 },
      children: [
        new TextRun({
          text: value && value.trim().length > 0 ? value.trim() : "Not applicable",
          size: 20,
          color: "2d3748",
          italics: !value || value.trim().length === 0,
        }),
      ],
    }),
  ];
}

function sectionTitle(title: string): Paragraph {
  return new Paragraph({
    spacing: { before: 240, after: 140 },
    children: [
      new TextRun({
        text: title,
        bold: true,
        size: 24, // 12pt
        color: "15803d", // RIDOH emerald green
      }),
    ],
  });
}

function subSectionTitle(title: string): Paragraph {
  return new Paragraph({
    spacing: { before: 140, after: 80 },
    children: [
      new TextRun({
        text: title,
        bold: true,
        size: 21,
        color: "163459",
      }),
    ],
  });
}

function checkboxList(allOptions: string[], selected: string[]): Table {
  const rows: TableRow[] = [];
  const selectedSet = new Set(selected || []);

  // Split options into pairs for 2-column layout
  for (let i = 0; i < allOptions.length; i += 2) {
    const opt1 = allOptions[i];
    const opt2 = allOptions[i + 1];

    const isSel1 = selectedSet.has(opt1);
    const isSel2 = opt2 ? selectedSet.has(opt2) : false;

    const cell1 = new TableCell({
      width: { size: 50, type: WidthType.PERCENTAGE },
      borders: {
        top: { style: BorderStyle.NONE },
        bottom: { style: BorderStyle.NONE },
        left: { style: BorderStyle.NONE },
        right: { style: BorderStyle.NONE },
      },
      children: [
        new Paragraph({
          spacing: { after: 60, before: 30 },
          children: [
            new TextRun({
              text: isSel1 ? "[X]  " : "[  ]  ",
              bold: isSel1,
              color: isSel1 ? "15803d" : "718096",
              size: 20,
            }),
            new TextRun({
              text: opt1,
              bold: isSel1,
              size: 20,
              color: isSel1 ? "0f243d" : "4a5568",
            }),
          ],
        }),
      ],
    });

    const cell2 = new TableCell({
      width: { size: 50, type: WidthType.PERCENTAGE },
      borders: {
        top: { style: BorderStyle.NONE },
        bottom: { style: BorderStyle.NONE },
        left: { style: BorderStyle.NONE },
        right: { style: BorderStyle.NONE },
      },
      children: opt2
        ? [
            new Paragraph({
              spacing: { after: 60, before: 30 },
              children: [
                new TextRun({
                  text: isSel2 ? "[X]  " : "[  ]  ",
                  bold: isSel2,
                  color: isSel2 ? "15803d" : "718096",
                  size: 20,
                }),
                new TextRun({
                  text: opt2,
                  bold: isSel2,
                  size: 20,
                  color: isSel2 ? "0f243d" : "4a5568",
                }),
              ],
            }),
          ]
        : [],
    });

    rows.push(new TableRow({ children: [cell1, cell2] }));
  }

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows,
  });
}

export async function generateIntakeDocx(data: AutismIntakeData): Promise<Buffer> {
  const speechOptions = [
    "Does not use spoken words",
    "Uses single words",
    "Uses phrases / sentences",
    "Communicates basic needs",
    "Responds to name",
    "Follows simple instructions",
    "Points or uses gestures",
    "Uses AAC / communication device",
  ];

  const socialOptions = [
    "Eye contact / shared attention",
    "Responds to social interaction",
    "Plays alongside / with other children",
    "Shows affection",
    "Shares interests with others",
    "Needs support with social interaction",
  ];

  const behaviourOptions = [
    "Frequent distress / meltdowns",
    "Repetitive movements or behaviours",
    "Sensitivity to sounds",
    "Sensitivity to light / touch / textures",
    "Difficulty with changes in routine",
    "Wandering / running away",
    "Aggression",
    "Self-injurious behaviour",
  ];

  const medicalConditionOptions = [
    "Seizures / convulsions",
    "Constipation",
    "Diarrhoea",
    "Bloating / abdominal discomfort",
    "Food allergy / intolerance",
    "Sleep difficulties",
    "Frequent infections",
    "Feeding difficulties",
    "Other diagnosed gastrointestinal condition",
    "Previous hospitalisation",
    "Previous surgery",
  ];

  const interventionOptions = [
    "Speech and language therapy",
    "Occupational therapy",
    "Behavioural / developmental support",
    "Physiotherapy",
    "Feeding therapy",
    "Medical treatment",
    "Nutritional support",
    "Other",
  ];

  const priorityOptions = [
    "Functional communication",
    "Understanding / following instructions",
    "Social engagement",
    "Sleep routine",
    "Feeding / nutritional variety",
    "Digestive comfort / regularity",
    "Emotional and behavioural regulation",
    "Daily living skills / independence",
    "School participation",
    "Other",
  ];

  const documentCategoryOptions = [
    "Diagnostic / developmental assessment",
    "Medical summary",
    "Recent laboratory / investigation results",
    "Therapy reports",
    "Medication / supplement list",
    "Growth records",
    "Other relevant records",
  ];

  const isCoreHolistic = data.selectedProgram === "Core Holistic Program";
  const isCerebralPalsy = data.selectedProgram === "Cerebral Palsy (CP) Care Program";
  const programTitle = isCerebralPalsy
    ? "CEREBRAL PALSY (CP) CARE PROGRAM"
    : isCoreHolistic
    ? "CORE HOLISTIC PROGRAM"
    : "PREMIUM PERSONALIZED AUTISM CARE PROGRAM";
  const formSubtitle = isCerebralPalsy
    ? "CEREBRAL PALSY (CP) CLINICAL ASSESSMENT FORM"
    : isCoreHolistic
    ? "PARENT & CHILD INTAKE / ASSESSMENT FORM"
    : "PARENT & CHILD COMPREHENSIVE INTAKE FORM";
  const packageLabel = isCerebralPalsy
    ? "ASSESSMENT TYPE: "
    : isCoreHolistic
    ? "PACKAGE STRUCTURE: "
    : "PROGRAM DURATION: ";
  const packageValue = isCerebralPalsy
    ? "CEREBRAL PALSY CLINICAL ASSESSMENT"
    : isCoreHolistic
    ? "THREE-PHASE PACKAGE STRUCTURED SUPPORT"
    : "3 MONTHS";

  if (isCerebralPalsy) {
    const cpDoc = new Document({
      sections: [
        {
          properties: {},
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 80 },
              children: [
                new TextRun({
                  text: "RIDOH NATUROPATHIC HEALTHCARE LTD.",
                  bold: true,
                  size: 26,
                  color: "163459",
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 100 },
              children: [
                new TextRun({
                  text: programTitle,
                  bold: true,
                  size: 24,
                  color: "15803d",
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 160 },
              children: [
                new TextRun({
                  text: formSubtitle,
                  bold: true,
                  size: 22,
                  color: "163459",
                }),
              ],
            }),
            new Paragraph({
              spacing: { after: 140 },
              children: [
                new TextRun({ text: "Assessment Reference ID: ", bold: true, size: 19 }),
                new TextRun({ text: data.intakeId || "N/A", bold: true, color: "15803d", size: 19 }),
                new TextRun({ text: "   |   Submitted At: ", bold: true, size: 19 }),
                new TextRun({ text: data.submissionDateFormatted || new Date().toLocaleString(), size: 19 }),
              ],
            }),

            sectionTitle("01. PATIENT & CONTACT DETAILS"),
            field("Patient full name", data.childFullName),
            field("Date of birth", data.dateOfBirth),
            field("Visit / Form date", data.visitDate),
            field("Age", data.currentAge),
            field("Sex", data.sex),
            field("Weight (kg)", data.currentWeight),
            field("Date weighed", data.weightDateWeighed),
            field("Phone / WhatsApp", data.whatsappNumber),
            field("Email address", data.emailAddress),
            field("Person completing this form", data.parentFullName),
            field("Relationship to patient", data.relationshipToChild),
            field("City and country", data.stateCity || data.countryOfResidence),
            field("Preferred consultation", data.preferredConsultation),

            sectionTitle("02. REASON FOR VISIT, BIRTH & VACCINATION HISTORY"),
            ...longField("Main concerns, onset & recent changes", data.greatestConcern),
            ...longField("What would help most in daily life", data.threeMonthGoals),
            field("CP Diagnosis status", data.cpDiagnosisStatus),
            ...longField("Diagnosis details (who, when, type & body parts)", data.cpDiagnosisDetails),
            field("Pregnancy, birth & early infancy history", (data.cpBirthHistory || []).join(", ")),
            ...longField("Birth & early infancy notes", data.cpBirthHistoryNotes),
            field("Vaccination / immunization status", data.vaccinationStatus),
            ...longField("Vaccination notes / reactions", data.vaccinationNotes),

            sectionTitle("03. MOVEMENT & COMMUNICATION"),
            field("Can do without help", (data.cpIndependentSkills || []).join(", ")),
            ...longField("Help or equipment needed", data.cpEquipmentNeeded),
            field("Communication methods", (data.cpCommunicationMethods || []).join(", ")),
            ...longField("Stiffness, spasms, unusual movements, pain or skill loss", data.cpStiffnessSpasmsPain),

            sectionTitle("04. HEALTH & CURRENT CARE"),
            field("Eating & drinking methods", (data.cpFeedingMethods || []).join(", ")),
            field("Health concerns noticed", (data.cpHealthConcerns || []).join(", ")),
            ...longField("Seizure history (last date, frequency, duration, rescue medicine)", data.cpSeizureDetails),
            ...longField("Other conditions, hospital stays or operations (incl. kidney/liver)", data.cpHospitalHistory),
            ...longField("Current care / therapies and what has helped", data.cpCurrentCare),

            sectionTitle("05. MEDICINES, HERBAL PRODUCTS & ALLERGIES"),
            ...longField("Medicines, supplements & herbal products", data.currentMedications),
            ...longField("Allergies, unwanted effects or recently stopped medicines", data.knownAllergies),

            sectionTitle("ACKNOWLEDGEMENT"),
            field("Completed by", data.ackParentFullName || data.parentFullName),
            field("Typed signature", data.typedSignature),
            field("Submission date", data.signatureDate || new Date().toISOString().slice(0, 10)),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 240 },
              children: [
                new TextRun({
                  text: `${OFFICIAL_CLINIC_NAME} | ${OFFICIAL_CLINIC_PHONE} | ${OFFICIAL_CLINIC_WEBSITE} | ${OFFICIAL_CLINIC_ADDRESS}`,
                  size: 16,
                  color: "718096",
                }),
              ],
            }),
          ],
        },
      ],
    });
    return Buffer.from(await Packer.toBuffer(cpDoc));
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          // Header / Title
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 80 },
            children: [
              new TextRun({
                text: "RIDOH NATUROPATHIC HEALTHCARE LTD.",
                bold: true,
                size: 26,
                color: "163459",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 120 },
            children: [
              new TextRun({
                text: programTitle,
                bold: true,
                size: 24,
                color: "15803d",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 180 },
            children: [
              new TextRun({
                text: formSubtitle,
                bold: true,
                size: 22,
                color: "163459",
              }),
            ],
          }),

          // Metadata Reference Box
          new Paragraph({
            spacing: { after: 140 },
            children: [
              new TextRun({ text: "Intake Reference ID: ", bold: true, size: 19 }),
              new TextRun({ text: data.intakeId || "N/A", bold: true, color: "15803d", size: 19 }),
              new TextRun({ text: "   |   Submitted At: ", bold: true, size: 19 }),
              new TextRun({ text: data.submissionDateFormatted || new Date().toLocaleString(), size: 19 }),
            ],
          }),

          // Programme & Duration Table Box
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    shading: { fill: "f0f4f9", type: ShadingType.CLEAR },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { before: 80, after: 80 },
                        children: [
                          new TextRun({ text: "PROGRAMME: ", bold: true, size: 21, color: "163459" }),
                          new TextRun({ text: programTitle, bold: true, size: 21, color: "15803d" }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    shading: { fill: "f0f4f9", type: ShadingType.CLEAR },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { before: 80, after: 80 },
                        children: [
                          new TextRun({ text: packageLabel, bold: true, size: 21, color: "163459" }),
                          new TextRun({ text: packageValue, bold: true, size: 21, color: "163459" }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          // Intro Note
          new Paragraph({
            spacing: { before: 180, after: 180 },
            children: [
              new TextRun({
                text: "Dear Parent/Guardian, ",
                bold: true,
                size: 20,
              }),
              new TextRun({
                text: "Thank you for choosing RIDOH Naturopathic Healthcare. This form helps our team understand your child’s developmental, medical, nutritional and family-support needs before consultation. Please answer as accurately as possible. If a question does not apply, write “Not applicable.”",
                size: 20,
                color: "4a5568",
              }),
            ],
          }),

          // SECTION 1
          sectionTitle("SECTION 1: PARENT / GUARDIAN INFORMATION"),
          field("1. Parent/Guardian full name", data.parentFullName),
          field("2. Relationship to child", data.relationshipToChild),
          field("3. WhatsApp number (include country code)", data.whatsappNumber),
          field("4. Alternative phone number", data.altPhoneNumber),
          field("5. Email address", data.emailAddress),
          field("6. Country of residence", data.countryOfResidence),
          field("7. State / city", data.stateCity),
          field("8. Preferred consultation", data.preferredConsultation),

          // SECTION 2
          sectionTitle("SECTION 2: CHILD’S INFORMATION"),
          field("1. Child’s full name", data.childFullName),
          field("2. Date of birth", data.dateOfBirth),
          field("3. Current age", data.currentAge),
          field("4. Sex", data.sex),
          field("5. Current weight (if known)", data.currentWeight),
          field("6. Current height (if known)", data.currentHeight),
          field("7. Does the child attend school? If yes, state school type", data.attendsSchool),
          field("8. Who is the child’s primary caregiver?", data.primaryCaregiver),

          // SECTION 3
          sectionTitle("SECTION 3: DIAGNOSIS & DEVELOPMENTAL HISTORY"),
          field("1. Has your child received an autism diagnosis?", data.autismDiagnosis),
          field("2. Who made the diagnosis / assessment, and when?", data.diagnosingProfessional),
          field("3. What level of support needs was communicated?", data.supportLevelCommunicated),
          field("4. At what age did you first notice developmental differences?", data.ageFirstNoticedDifferences),
          ...longField("5. Was your child previously meeting developmental milestones? Please describe", data.previouslyMeetingMilestones),
          field("6. Has your child lost any previously acquired skills?", data.lostSkills),
          ...(data.lostSkills === "Yes"
            ? longField("   Explanation of lost skills", data.lostSkillsExplanation)
            : []),
          ...longField("7. Other diagnosed conditions or developmental concerns", data.otherDiagnosedConditions),

          // SECTION 4
          sectionTitle("SECTION 4: CURRENT DEVELOPMENTAL PROFILE"),
          subSectionTitle("A. Speech & Communication"),
          checkboxList(speechOptions, data.speechPatterns),
          ...longField("Additional details about communication", data.speechDetails),

          subSectionTitle("B. Social Interaction"),
          checkboxList(socialOptions, data.socialPatterns),
          ...longField("Additional details about social interaction", data.socialDetails),

          subSectionTitle("C. Behaviour & Sensory Patterns"),
          checkboxList(behaviourOptions, data.behaviourPatterns),
          ...longField("Please describe triggers, frequency, safety concerns or other observations", data.behaviourDetails),

          // SECTION 5
          sectionTitle("SECTION 5: MEDICAL HISTORY & CURRENT HEALTH"),
          checkboxList(medicalConditionOptions, data.medicalConditions),
          ...longField("1. Details including dates where known", data.medicalDetails),
          ...longField("2. Current medications (name, dose, frequency and reason)", data.currentMedications),
          ...longField("3. Current supplements / herbal products (name, dose and frequency)", data.currentSupplements),
          ...longField("4. Known allergies or previous adverse reactions", data.knownAllergies),
          ...longField("5. Child’s primary doctor / specialist and contact details (optional)", data.primaryDoctorDetails),

          // SECTION 6
          sectionTitle("SECTION 6: NUTRITION & DAILY ROUTINE"),
          ...longField("1. Describe a typical day of meals and snacks", data.typicalMeals),
          ...longField("2. Foods the child prefers", data.preferredFoods),
          ...longField("3. Foods the child refuses or avoids", data.refusedFoods),
          ...longField("4. Does the child have a restricted or selective diet? Please explain", data.selectiveDietExplanation),
          field("5. Typical daily water intake (if known)", data.dailyWaterIntake),
          ...longField("6. Bowel movement frequency and any concerns", data.bowelHabits),
          ...longField("7. Usual bedtime, wake-up time and total sleep", data.sleepRoutine),
          ...longField("8. Physical activity / play and screen-time routine", data.screenTimeRoutine),

          // SECTION 7
          sectionTitle("SECTION 7: PREVIOUS & CURRENT INTERVENTIONS"),
          checkboxList(interventionOptions, data.interventionsReceived),
          ...longField("1. Services or interventions child is currently receiving and frequency", data.currentInterventionsDetails),
          ...longField("2. What has been helpful so far?", data.helpfulInterventions),
          ...longField("3. What has not been helpful or caused concern?", data.unhelpfulInterventions),
          ...longField("4. Has the child had previous assessments? Please list and attach reports", data.previousAssessmentsList),

          // SECTION 8
          sectionTitle("SECTION 8: PARENT’S PRIORITIES & GOALS"),
          new Paragraph({
            spacing: { after: 100 },
            children: [
              new TextRun({
                text: "Selected focus areas for support and monitoring (not guaranteed outcomes):",
                italics: true,
                size: 19,
                color: "718096",
              }),
            ],
          }),
          checkboxList(priorityOptions, data.priorityAreas),
          ...longField("1. What is your greatest concern at present?", data.greatestConcern),
          ...longField("2. What are the three most important goals for the next three months?", data.threeMonthGoals),
          ...longField("3. What changes would you consider meaningful progress for your child?", data.meaningfulProgressDefinition),

          // SECTION 9
          sectionTitle("SECTION 9: FAMILY SUPPORT & PROGRAM PARTICIPATION"),
          field("1. Who will implement or support the child’s day-to-day care plan?", data.planImplementer),
          field("2. Can a parent / caregiver participate in coaching and review sessions?", data.canParticipateInCoaching),
          field("3. Preferred days / times for virtual reviews", data.preferredReviewTimes),
          field("4. Do you have reliable internet access for virtual support?", data.hasReliableInternet),
          ...longField("5. Cultural, dietary, accessibility or practical considerations we should know", data.culturalPracticalConsiderations),
          ...longField("6. Anything else you would like the care team to understand", data.additionalCareNotes),

          // SECTION 10
          sectionTitle("SECTION 10: SUPPORTING DOCUMENTS"),
          checkboxList(documentCategoryOptions, data.selectedDocumentTypes),
          ...(data.attachmentsList && data.attachmentsList.length > 0
            ? [
                new Paragraph({
                  spacing: { before: 100, after: 60 },
                  children: [
                    new TextRun({ text: "Attached Files Uploaded Online:", bold: true, size: 20 }),
                  ],
                }),
                ...data.attachmentsList.map(
                  (att, idx) =>
                    new Paragraph({
                      spacing: { after: 40 },
                      indent: { left: 240 },
                      children: [
                        new TextRun({
                          text: `${idx + 1}. ${att.originalName} (${Math.round(att.size / 1024)} KB, ${att.mimeType})`,
                          size: 19,
                          color: "2d3748",
                        }),
                      ],
                    })
                ),
              ]
            : [
                new Paragraph({
                  spacing: { before: 80, after: 60 },
                  children: [
                    new TextRun({
                      text: "No supporting files were uploaded with this submission. Documents can be shared directly during initial consultation.",
                      italics: true,
                      size: 19,
                      color: "718096",
                    }),
                  ],
                }),
              ]),

          // SECTION 11 / 12
          ...(isCoreHolistic
            ? [
                sectionTitle("SECTION 11: CORE HOLISTIC PROGRAM INFORMATION"),
                new Paragraph({
                  spacing: { after: 80 },
                  children: [
                    new TextRun({
                      text: "The RIDOH Core Holistic Program is a structured three-phase autism support package. The program components shown in the program information include:",
                      size: 19,
                      color: "2d3748",
                    }),
                  ],
                }),
                checkboxList(
                  [
                    "Assessment & initial support",
                    "Personalized ongoing support",
                    "Review & maintenance",
                    "RIDOH three-phase herbal package",
                    "Nutrition guidance",
                    "Scheduled reviews",
                  ],
                  data.coreHolisticComponents && data.coreHolisticComponents.length > 0
                    ? data.coreHolisticComponents
                    : [
                        "Assessment & initial support",
                        "Personalized ongoing support",
                        "Review & maintenance",
                        "RIDOH three-phase herbal package",
                        "Nutrition guidance",
                        "Scheduled reviews",
                      ]
                ),
                new Paragraph({
                  spacing: { before: 80, after: 120 },
                  children: [
                    new TextRun({
                      text: "Superfood, camel milk and shipping are arranged separately and are not included in the standard three-phase package. Please ask the RIDOH team to confirm the current written itemization and schedule before enrollment.\n" +
                            "The exact recommendations and suitability of any product or intervention must be reviewed against the child’s age, medical history, allergies and current medications by an appropriately qualified healthcare professional.",
                      size: 19,
                      color: "2d3748",
                    }),
                  ],
                }),
                sectionTitle("SECTION 12: PARENT / GUARDIAN ACKNOWLEDGEMENT"),
                new Paragraph({
                  spacing: { after: 120 },
                  children: [
                    new TextRun({
                      text: "• I have provided information that is accurate and complete to the best of my knowledge.\n" +
                            "• I have disclosed the child’s current medicines, supplements, allergies and relevant medical history.\n" +
                            "• I understand that an individual assessment is required before a care plan is finalized.\n" +
                            "• I understand that superfood, camel milk and shipping are arranged separately, unless confirmed otherwise in writing.\n" +
                            "• I understand that this program does not replace necessary medical care, developmental interventions, speech therapy, occupational therapy or specialist services.\n" +
                            "• I understand that no cure or specific clinical outcome is promised and that progress varies between children.\n" +
                            "• I will consult the child’s treating clinician before changing or stopping prescribed treatment.",
                      size: 19,
                      color: "2d3748",
                    }),
                  ],
                }),
              ]
            : [
                sectionTitle("SECTION 11: PROGRAM INFORMATION & ACKNOWLEDGEMENT"),
                new Paragraph({
                  spacing: { after: 120 },
                  children: [
                    new TextRun({
                      text: "• The Premium Personalized Autism Care Program is a structured three-month support program.\n" +
                            "• Program components include comprehensive intake assessment, an individualized three-phase care plan, individual nutrition guidance, parent coaching, a dedicated case coordinator, progress reports and priority virtual support.\n" +
                            "• Therapy, laboratory tests, external specialist consultations and shipping are arranged separately where applicable.\n" +
                            "• The care plan is prepared after appropriate assessment and may be adjusted according to the child’s needs and progress.\n" +
                            "• The program does not replace necessary medical care, developmental interventions, speech therapy, occupational therapy or specialist services.\n" +
                            "• No cure or specific clinical outcome is promised. Progress varies between children.\n" +
                            "• I will provide accurate and complete information, including the child’s medications, supplements, allergies and relevant medical history.",
                      size: 19,
                      color: "2d3748",
                    }),
                  ],
                }),
              ]),

          field("Parent / Guardian full name", data.ackParentFullName || data.parentFullName),
          field("Signature (typed confirmation)", data.typedSignature),
          field("Date of submission", data.signatureDate || new Date().toISOString().slice(0, 10)),

          // IMPORTANT EMERGENCY CALLOUT BOX
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 100, type: WidthType.PERCENTAGE },
                    shading: { fill: "fff5f5", type: ShadingType.CLEAR },
                    borders: {
                      top: { style: BorderStyle.SINGLE, color: "e53e3e", size: 12 },
                      bottom: { style: BorderStyle.SINGLE, color: "e53e3e", size: 12 },
                      left: { style: BorderStyle.SINGLE, color: "e53e3e", size: 12 },
                      right: { style: BorderStyle.SINGLE, color: "e53e3e", size: 12 },
                    },
                    children: [
                      new Paragraph({
                        spacing: { before: 100, after: 100 },
                        children: [
                          new TextRun({
                            text: "IMPORTANT MEDICAL NOTICE: ",
                            bold: true,
                            size: 20,
                            color: "c53030",
                          }),
                          new TextRun({
                            text: "If your child has a seizure, sudden loss of skills, serious feeding or hydration problem, breathing difficulty, or another urgent medical concern, seek prompt care from an appropriately qualified health professional or emergency service. Do not stop prescribed treatment without speaking with the prescriber.",
                            size: 19,
                            color: "742a2a",
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          // Clinic Footer
          new Paragraph({
            spacing: { before: 200, after: 60 },
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: OFFICIAL_CLINIC_NAME.toUpperCase(),
                bold: true,
                size: 20,
                color: "163459",
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 40 },
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: `Call/WhatsApp: ${OFFICIAL_CLINIC_PHONE}   |   Website: ${OFFICIAL_CLINIC_WEBSITE}`,
                size: 18,
                color: "4a5568",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: OFFICIAL_CLINIC_ADDRESS,
                size: 16,
                color: "718096",
              }),
            ],
          }),
        ],
      },
    ],
  });

  return await Packer.toBuffer(doc);
}
