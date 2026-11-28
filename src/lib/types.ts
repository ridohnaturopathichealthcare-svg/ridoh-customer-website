export interface CustomerRegistrationPayload {
  fullName: string;
  phone: string;
  whatsapp?: string;
  email?: string;
  location: string;
  customerType: "New Customer" | "Existing Customer";
  interest: string;
  enquiryType: string;
  preferredContact: "Phone Call" | "WhatsApp" | "Email";
  referralSource?: string;
  concernsSummary?: string;
  consultationFormat?: string;
  preferredClinic?: string;
  preferredTimeframe?: string;
  consent: boolean;
  honeypot?: string; // anti-bot trap
}

export interface SubmissionResponse {
  success: boolean;
  reference?: string;
  submittedAt?: string;
  message: string;
  code?: string;
  details?: Record<string, string>;
}
