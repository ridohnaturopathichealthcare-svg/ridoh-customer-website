import PDFDocument from "pdfkit";
import { AutismIntakeData } from "./autism-intake-types";
import {
  OFFICIAL_CLINIC_NAME,
  OFFICIAL_CLINIC_ADDRESS,
  OFFICIAL_CLINIC_PHONE,
  OFFICIAL_CLINIC_WEBSITE,
} from "./clinic-info";

export function generateIntakePdf(data: AutismIntakeData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margin: 40,
        info: {
          Title: `RIDOH Autism Intake - ${data.childFullName || "Child"}`,
          Author: "RIDOH Naturopathic Healthcare Ltd.",
          Subject: "Parent & Child Comprehensive Intake Form",
        },
      });

      const chunks: Buffer[] = [];
      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", (err) => reject(err));

      const navy = "#163459";
      const green = "#15803d";
      const darkText = "#2d3748";
      const grayText = "#718096";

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

      // Header
      doc.fontSize(16).fillColor(navy).font("Helvetica-Bold").text("RIDOH NATUROPATHIC HEALTHCARE LTD.", { align: "center" });
      doc.moveDown(0.2);
      doc.fontSize(13).fillColor(green).text(programTitle, { align: "center" });
      doc.moveDown(0.2);
      doc.fontSize(11).fillColor(navy).text(formSubtitle, { align: "center" });
      doc.moveDown(0.4);

      // Metadata line
      doc.fontSize(8.5).fillColor(grayText).font("Helvetica").text(
        `Intake Ref: ${data.intakeId || "N/A"}  |  Submitted: ${data.submissionDateFormatted || new Date().toLocaleString()}`,
        { align: "center" }
      );
      doc.moveDown(0.6);

      // Programme & Duration Table Box
      const tableTop = doc.y;
      doc.rect(40, tableTop, 515, 26).fillAndStroke("#f0f4f9", "#cbd5e1");
      doc.fontSize(9).fillColor(navy).font("Helvetica-Bold")
        .text("PROGRAMME: ", 45, tableTop + 8, { continued: true })
        .fillColor(green).text(programTitle, { continued: true })
        .fillColor(navy).text(`   |   ${packageLabel}`, { continued: true })
        .text(packageValue);
      doc.y = tableTop + 34;

      // Intro note
      doc.fontSize(8.5).fillColor(darkText).font("Helvetica-Bold")
        .text("Dear Parent/Guardian, ", { continued: true })
        .font("Helvetica")
        .text(
          "Thank you for choosing RIDOH Naturopathic Healthcare. This form helps our team understand your child’s developmental, medical, nutritional and family-support needs before consultation. Please answer as accurately as possible. If a question does not apply, write “Not applicable.”"
        );
      doc.moveDown(0.8);

      const printSectionHeader = (title: string) => {
        if (doc.y > 700) doc.addPage();
        doc.moveDown(0.4);
        doc.fontSize(10.5).fillColor(green).font("Helvetica-Bold").text(title);
        doc.moveDown(0.3);
      };

      const printSubHeader = (title: string) => {
        if (doc.y > 720) doc.addPage();
        doc.fontSize(9.5).fillColor(navy).font("Helvetica-Bold").text(title);
        doc.moveDown(0.2);
      };

      const printField = (label: string, value?: string) => {
        if (doc.y > 740) doc.addPage();
        doc.fontSize(8.5).fillColor(navy).font("Helvetica-Bold").text(label + ": ", { continued: true });
        const valText = value && value.trim().length > 0 ? value.trim() : "Not applicable";
        doc.font("Helvetica").fillColor(darkText).text(valText);
        doc.moveDown(0.25);
      };

      const printLongField = (label: string, value?: string) => {
        if (doc.y > 720) doc.addPage();
        doc.fontSize(8.5).fillColor(navy).font("Helvetica-Bold").text(label + ":");
        const valText = value && value.trim().length > 0 ? value.trim() : "Not applicable";
        doc.fontSize(8.5).font(valText === "Not applicable" ? "Helvetica-Oblique" : "Helvetica")
          .fillColor(valText === "Not applicable" ? grayText : darkText)
          .text(valText, { indent: 12 });
        doc.moveDown(0.3);
      };

      const printCheckboxes = (allOpts: string[], selected: string[]) => {
        const selSet = new Set(selected || []);
        const colWidth = 250;
        const startX = 40;

        for (let i = 0; i < allOpts.length; i += 2) {
          if (doc.y > 740) doc.addPage();
          const opt1 = allOpts[i];
          const opt2 = allOpts[i + 1];

          const is1 = selSet.has(opt1);
          const is2 = opt2 ? selSet.has(opt2) : false;

          const yPos = doc.y;

          // Col 1
          doc.fontSize(8).fillColor(is1 ? green : grayText).font("Helvetica-Bold")
            .text(is1 ? "[X] " : "[  ] ", startX, yPos, { continued: true })
            .fillColor(is1 ? navy : darkText).font(is1 ? "Helvetica-Bold" : "Helvetica")
            .text(opt1, { width: colWidth });

          // Col 2
          if (opt2) {
            doc.fontSize(8).fillColor(is2 ? green : grayText).font("Helvetica-Bold")
              .text(is2 ? "[X] " : "[  ] ", startX + colWidth + 10, yPos, { continued: true })
              .fillColor(is2 ? navy : darkText).font(is2 ? "Helvetica-Bold" : "Helvetica")
              .text(opt2, { width: colWidth });
          }

          doc.moveDown(0.2);
        }
        doc.moveDown(0.3);
      };

      if (isCerebralPalsy) {
        printSectionHeader("01. PATIENT & CONTACT DETAILS");
        printField("Patient full name", data.childFullName);
        printField("Date of birth", data.dateOfBirth);
        printField("Visit / Form date", data.visitDate);
        printField("Age", data.currentAge);
        printField("Sex", data.sex);
        printField("Weight (kg)", data.currentWeight);
        printField("Date weighed", data.weightDateWeighed);
        printField("Phone / WhatsApp", data.whatsappNumber);
        printField("Email address", data.emailAddress);
        printField("Person completing form", data.parentFullName);
        printField("Relationship to patient", data.relationshipToChild);
        printField("City and country", data.stateCity || data.countryOfResidence);
        printField("Preferred consultation", data.preferredConsultation);

        printSectionHeader("02. REASON FOR VISIT, BIRTH & VACCINATION HISTORY");
        printLongField("Main concerns, onset & recent changes", data.greatestConcern);
        printLongField("What would help most in daily life", data.threeMonthGoals);
        printField("CP Diagnosis status", data.cpDiagnosisStatus);
        printLongField("Diagnosis details (who, when, type & body parts)", data.cpDiagnosisDetails);
        printField("Pregnancy, birth & early infancy history", (data.cpBirthHistory || []).join(", "));
        printLongField("Birth & early infancy notes", data.cpBirthHistoryNotes);
        printField("Vaccination / immunization status", data.vaccinationStatus);
        printLongField("Vaccination notes / reactions", data.vaccinationNotes);

        printSectionHeader("03. MOVEMENT & COMMUNICATION");
        printField("Can do without help", (data.cpIndependentSkills || []).join(", "));
        printLongField("Help or equipment needed (moving, dressing, eating)", data.cpEquipmentNeeded);
        printField("Communication methods", (data.cpCommunicationMethods || []).join(", "));
        printLongField("Stiffness, spasms, unusual movements, pain or skill loss", data.cpStiffnessSpasmsPain);

        printSectionHeader("04. HEALTH & CURRENT CARE");
        printField("Eating & drinking methods", (data.cpFeedingMethods || []).join(", "));
        printField("Health concerns noticed", (data.cpHealthConcerns || []).join(", "));
        printLongField("Seizure history (last date, frequency, duration, rescue med)", data.cpSeizureDetails);
        printLongField("Other conditions, hospital stays, operations (incl. kidney/liver)", data.cpHospitalHistory);
        printLongField("Current care / therapies and what has helped", data.cpCurrentCare);

        printSectionHeader("05. MEDICINES, HERBAL PRODUCTS & ALLERGIES");
        printLongField("Medicines, supplements & herbal products", data.currentMedications);
        printLongField("Allergies, unwanted effects or recently stopped medicines", data.knownAllergies);

        if (data.attachmentsList && data.attachmentsList.length > 0) {
          printSubHeader("Supporting Documents Attached:");
          data.attachmentsList.forEach((f, idx) => {
            printField(`Attachment ${idx + 1}`, `${f.originalName} (${Math.round(f.size / 1024)} KB)`);
          });
        }

        printSectionHeader("ACKNOWLEDGEMENT & CONFIRMATION");
        printField("Completed by", data.ackParentFullName || data.parentFullName);
        printField("Signature (typed confirmation)", data.typedSignature);
        printField("Date of submission", data.signatureDate || new Date().toISOString().slice(0, 10));

        if (doc.y > 680) doc.addPage();
        const warnTop = doc.y + 4;
        doc.rect(40, warnTop, 515, 38).fillAndStroke("#fff5f5", "#e53e3e");
        doc.fontSize(8).fillColor("#c53030").font("Helvetica-Bold")
          .text("IMPORTANT MEDICAL NOTICE: ", 46, warnTop + 6, { continued: true })
          .fillColor("#742a2a").font("Helvetica")
          .text(
            "For active or prolonged seizures, choking, breathing difficulty, sudden loss of skills, or dehydration, seek immediate emergency hospital care. Do not stop prescribed medicines without speaking with the prescriber.",
            { width: 500 }
          );
        doc.y = warnTop + 46;

        doc.fontSize(8).fillColor(navy).font("Helvetica-Bold").text(OFFICIAL_CLINIC_NAME.toUpperCase(), { align: "center" });
        doc.fontSize(7.5).fillColor(grayText).font("Helvetica")
          .text(`Call/WhatsApp: ${OFFICIAL_CLINIC_PHONE}  |  Website: ${OFFICIAL_CLINIC_WEBSITE}`, { align: "center" })
          .text(OFFICIAL_CLINIC_ADDRESS, { align: "center" });

        doc.end();
        return;
      }

      // SECTION 1
      printSectionHeader("SECTION 1: PARENT / GUARDIAN INFORMATION");
      printField("1. Parent/Guardian full name", data.parentFullName);
      printField("2. Relationship to child", data.relationshipToChild);
      printField("3. WhatsApp number", data.whatsappNumber);
      printField("4. Alternative phone number", data.altPhoneNumber);
      printField("5. Email address", data.emailAddress);
      printField("6. Country of residence", data.countryOfResidence);
      printField("7. State / city", data.stateCity);
      printField("8. Preferred consultation", data.preferredConsultation);

      // SECTION 2
      printSectionHeader("SECTION 2: CHILD’S INFORMATION");
      printField("1. Child’s full name", data.childFullName);
      printField("2. Date of birth", data.dateOfBirth);
      printField("3. Current age", data.currentAge);
      printField("4. Sex", data.sex);
      printField("5. Current weight", data.currentWeight);
      printField("6. Current height", data.currentHeight);
      printField("7. School attendance & type", data.attendsSchool);
      printField("8. Primary caregiver", data.primaryCaregiver);

      // SECTION 3
      printSectionHeader("SECTION 3: DIAGNOSIS & DEVELOPMENTAL HISTORY");
      printField("1. Autism diagnosis status", data.autismDiagnosis);
      printField("2. Diagnosing clinician / date", data.diagnosingProfessional);
      printField("3. Communicated support level", data.supportLevelCommunicated);
      printField("4. Age differences first noticed", data.ageFirstNoticedDifferences);
      printLongField("5. Previously meeting milestones", data.previouslyMeetingMilestones);
      printField("6. Has child lost skills?", data.lostSkills);
      if (data.lostSkills === "Yes") {
        printLongField("   Details of lost skills", data.lostSkillsExplanation);
      }
      printLongField("7. Other diagnosed conditions / concerns", data.otherDiagnosedConditions);

      // SECTION 4
      printSectionHeader("SECTION 4: CURRENT DEVELOPMENTAL PROFILE");
      printSubHeader("A. Speech & Communication");
      printCheckboxes(
        [
          "Does not use spoken words",
          "Uses single words",
          "Uses phrases / sentences",
          "Communicates basic needs",
          "Responds to name",
          "Follows simple instructions",
          "Points or uses gestures",
          "Uses AAC / communication device",
        ],
        data.speechPatterns
      );
      printLongField("Additional details about communication", data.speechDetails);

      printSubHeader("B. Social Interaction");
      printCheckboxes(
        [
          "Eye contact / shared attention",
          "Responds to social interaction",
          "Plays alongside / with other children",
          "Shows affection",
          "Shares interests with others",
          "Needs support with social interaction",
        ],
        data.socialPatterns
      );
      printLongField("Additional details about social interaction", data.socialDetails);

      printSubHeader("C. Behaviour & Sensory Patterns");
      printCheckboxes(
        [
          "Frequent distress / meltdowns",
          "Repetitive movements or behaviours",
          "Sensitivity to sounds",
          "Sensitivity to light / touch / textures",
          "Difficulty with changes in routine",
          "Wandering / running away",
          "Aggression",
          "Self-injurious behaviour",
        ],
        data.behaviourPatterns
      );
      printLongField("Triggers, frequency, safety concerns", data.behaviourDetails);

      // SECTION 5
      printSectionHeader("SECTION 5: MEDICAL HISTORY & CURRENT HEALTH");
      printCheckboxes(
        [
          "Seizures / convulsions",
          "Constipation",
          "Diarrhoea",
          "Bloating / abdominal discomfort",
          "Food allergy / intolerance",
          "Sleep difficulties",
          "Frequent infections",
          "Feeding difficulties",
          "Other diagnosed GI condition",
          "Previous hospitalisation",
          "Previous surgery",
        ],
        data.medicalConditions
      );
      printLongField("1. Details including dates", data.medicalDetails);
      printLongField("2. Current medications (dose, freq, reason)", data.currentMedications);
      printLongField("3. Current supplements / herbal products", data.currentSupplements);
      printLongField("4. Known allergies / adverse reactions", data.knownAllergies);
      printLongField("5. Child’s primary doctor / specialist", data.primaryDoctorDetails);

      // SECTION 6
      printSectionHeader("SECTION 6: NUTRITION & DAILY ROUTINE");
      printLongField("1. Typical day of meals and snacks", data.typicalMeals);
      printLongField("2. Preferred foods", data.preferredFoods);
      printLongField("3. Refused or avoided foods", data.refusedFoods);
      printLongField("4. Restricted / selective diet details", data.selectiveDietExplanation);
      printField("5. Typical daily water intake", data.dailyWaterIntake);
      printLongField("6. Bowel movement frequency and concerns", data.bowelHabits);
      printLongField("7. Bedtime, wake-up and total sleep", data.sleepRoutine);
      printLongField("8. Activity, play and screen-time routine", data.screenTimeRoutine);

      // SECTION 7
      printSectionHeader("SECTION 7: PREVIOUS & CURRENT INTERVENTIONS");
      printCheckboxes(
        [
          "Speech and language therapy",
          "Occupational therapy",
          "Behavioural / developmental support",
          "Physiotherapy",
          "Feeding therapy",
          "Medical treatment",
          "Nutritional support",
          "Other",
        ],
        data.interventionsReceived
      );
      printLongField("1. Current services & frequency", data.currentInterventionsDetails);
      printLongField("2. What has been helpful so far?", data.helpfulInterventions);
      printLongField("3. What has not been helpful?", data.unhelpfulInterventions);
      printLongField("4. Previous assessments / reports", data.previousAssessmentsList);

      // SECTION 8
      printSectionHeader("SECTION 8: PARENT’S PRIORITIES & GOALS");
      printCheckboxes(
        [
          "Functional communication",
          "Understanding / instructions",
          "Social engagement",
          "Sleep routine",
          "Feeding / nutritional variety",
          "Digestive comfort / regularity",
          "Emotional & behavioural regulation",
          "Daily living skills",
          "School participation",
          "Other",
        ],
        data.priorityAreas
      );
      printLongField("1. Greatest concern at present", data.greatestConcern);
      printLongField("2. Three most important goals for next 3 months", data.threeMonthGoals);
      printLongField("3. Meaningful progress definition", data.meaningfulProgressDefinition);

      // SECTION 9
      printSectionHeader("SECTION 9: FAMILY SUPPORT & PROGRAM PARTICIPATION");
      printField("1. Day-to-day care plan implementer", data.planImplementer);
      printField("2. Can participate in coaching & reviews?", data.canParticipateInCoaching);
      printField("3. Preferred virtual review days/times", data.preferredReviewTimes);
      printField("4. Reliable internet access?", data.hasReliableInternet);
      printLongField("5. Cultural, dietary or accessibility notes", data.culturalPracticalConsiderations);
      printLongField("6. Anything else care team should understand", data.additionalCareNotes);

      // SECTION 10
      printSectionHeader("SECTION 10: SUPPORTING DOCUMENTS");
      printCheckboxes(
        [
          "Diagnostic / assessment",
          "Medical summary",
          "Lab / investigation results",
          "Therapy reports",
          "Medication / supplement list",
          "Growth records",
          "Other relevant records",
        ],
        data.selectedDocumentTypes
      );

      if (data.attachmentsList && data.attachmentsList.length > 0) {
        doc.fontSize(8.5).fillColor(navy).font("Helvetica-Bold").text("Uploaded Files:");
        data.attachmentsList.forEach((att, idx) => {
          doc.fontSize(8).fillColor(darkText).font("Helvetica")
            .text(`${idx + 1}. ${att.originalName} (${Math.round(att.size / 1024)} KB) - ${att.mimeType}`, { indent: 12 });
        });
        doc.moveDown(0.4);
      } else {
        doc.fontSize(8).fillColor(grayText).font("Helvetica-Oblique")
          .text("No supporting files uploaded online.", { indent: 8 });
        doc.moveDown(0.4);
      }

      // SECTION 11 / 12
      if (isCoreHolistic) {
        const coreHolisticComponentOptions = [
          "Assessment & initial support",
          "Personalized ongoing support",
          "Review & maintenance",
          "RIDOH three-phase herbal package",
          "Nutrition guidance",
          "Scheduled reviews",
        ];

        printSectionHeader("SECTION 11: CORE HOLISTIC PROGRAM INFORMATION");
        doc.fontSize(8.2).fillColor(darkText).font("Helvetica")
          .text(
            "The RIDOH Core Holistic Program is a structured three-phase autism support package. The program components shown in the program information include:"
          );
        doc.moveDown(0.25);
        printCheckboxes(
          coreHolisticComponentOptions,
          data.coreHolisticComponents && data.coreHolisticComponents.length > 0
            ? data.coreHolisticComponents
            : coreHolisticComponentOptions
        );
        doc.fontSize(7.8).fillColor(darkText).font("Helvetica")
          .text(
            "Superfood, camel milk and shipping are arranged separately and are not included in the standard three-phase package. Please ask the RIDOH team to confirm the current written itemization and schedule before enrollment.\n" +
            "The exact recommendations and suitability of any product or intervention must be reviewed against the child's age, medical history, allergies and current medications by an appropriately qualified healthcare professional."
          );
        doc.moveDown(0.4);

        printSectionHeader("SECTION 12: PARENT / GUARDIAN ACKNOWLEDGEMENT");
        doc.fontSize(7.8).fillColor(darkText).font("Helvetica")
          .text(
            "• I have provided information that is accurate and complete to the best of my knowledge.\n" +
            "• I have disclosed the child's current medicines, supplements, allergies and relevant medical history.\n" +
            "• I understand that an individual assessment is required before a care plan is finalized.\n" +
            "• I understand that superfood, camel milk and shipping are arranged separately, unless confirmed otherwise in writing.\n" +
            "• I understand that this program does not replace necessary medical care, developmental interventions, speech therapy, occupational therapy or specialist services.\n" +
            "• I understand that no cure or specific clinical outcome is promised and that progress varies between children.\n" +
            "• I will consult the child's treating clinician before changing or stopping prescribed treatment."
          );
      } else {
        printSectionHeader("SECTION 11: PROGRAM INFORMATION & ACKNOWLEDGEMENT");
        doc.fontSize(7.8).fillColor(darkText).font("Helvetica")
          .text(
            "• The Premium Personalized Autism Care Program is a structured three-month support program.\n" +
            "• Program components include comprehensive intake assessment, individualized three-phase care plan, nutrition guidance, parent coaching, dedicated case coordinator, progress reports, and priority virtual support.\n" +
            "• Therapy, laboratory tests, external specialist consultations, and shipping are arranged separately where applicable.\n" +
            "• The care plan is prepared after appropriate assessment and may be adjusted according to the child's needs.\n" +
            "• The program does not replace necessary medical care, developmental interventions, speech therapy, or specialist services.\n" +
            "• No cure or specific clinical outcome is promised. Progress varies between children.\n" +
            "• I confirm accurate and complete information has been provided regarding medications, supplements, allergies, and history."
          );
      }
      doc.moveDown(0.5);

      printField("Parent / Guardian full name", data.ackParentFullName || data.parentFullName);
      printField("Signature (typed confirmation)", data.typedSignature);
      printField("Date of submission", data.signatureDate || new Date().toISOString().slice(0, 10));

      // Emergency Callout Box
      if (doc.y > 680) doc.addPage();
      const warnTop = doc.y + 4;
      doc.rect(40, warnTop, 515, 38).fillAndStroke("#fff5f5", "#e53e3e");
      doc.fontSize(8).fillColor("#c53030").font("Helvetica-Bold")
        .text("IMPORTANT MEDICAL NOTICE: ", 46, warnTop + 6, { continued: true })
        .fillColor("#742a2a").font("Helvetica")
        .text(
          "If your child has a seizure, sudden loss of skills, serious feeding or hydration problem, breathing difficulty, or another urgent medical concern, seek prompt care from an appropriately qualified health professional or emergency service. Do not stop prescribed treatment without speaking with the prescriber.",
          { width: 500 }
        );
      doc.y = warnTop + 46;

      // Clinic Address Footer
      doc.fontSize(8).fillColor(navy).font("Helvetica-Bold").text(OFFICIAL_CLINIC_NAME.toUpperCase(), { align: "center" });
      doc.fontSize(7.5).fillColor(grayText).font("Helvetica")
        .text(`Call/WhatsApp: ${OFFICIAL_CLINIC_PHONE}  |  Website: ${OFFICIAL_CLINIC_WEBSITE}`, { align: "center" })
        .text(OFFICIAL_CLINIC_ADDRESS, { align: "center" });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
