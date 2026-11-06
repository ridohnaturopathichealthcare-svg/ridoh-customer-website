import fs from "fs";
import path from "path";
import crypto from "crypto";
import { AutismIntakeData } from "./autism-intake-types";

const STORAGE_ROOT =
  process.env.INTAKE_STORAGE_DIR ||
  path.join(process.cwd(), "storage", "intakes");

function ensureDirectoryExists(dirPath: string) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

export function generateIntakeReference(): string {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, "");
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `RID-AUT-${dateStr}-${randomPart}`;
}

export function generateDownloadToken(): string {
  return crypto.randomBytes(24).toString("hex");
}

export function getIntakeDir(intakeId: string): string {
  return path.join(STORAGE_ROOT, intakeId);
}

export function getAttachmentsDir(intakeId: string): string {
  return path.join(getIntakeDir(intakeId), "attachments");
}

export async function saveIntakeRecord(
  intakeId: string,
  data: AutismIntakeData,
  token: string
): Promise<void> {
  const intakeDir = getIntakeDir(intakeId);
  ensureDirectoryExists(intakeDir);
  ensureDirectoryExists(getAttachmentsDir(intakeId));

  const metadata = {
    intakeId,
    token,
    createdAt: new Date().toISOString(),
    data,
  };

  const metadataPath = path.join(intakeDir, "data.json");
  fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2), "utf8");
}

export function getIntakeRecord(
  intakeId: string
): { data: AutismIntakeData; token: string; createdAt: string } | null {
  // Sanitize intakeId to prevent directory traversal
  const sanitizedId = intakeId.replace(/[^A-Za-z0-9_-]/g, "");
  const metadataPath = path.join(getIntakeDir(sanitizedId), "data.json");

  if (!fs.existsSync(metadataPath)) {
    return null;
  }

  try {
    const raw = fs.readFileSync(metadataPath, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Error reading intake record:", err);
    return null;
  }
}

export function verifyIntakeAccess(
  intakeId: string,
  providedToken?: string | null
): boolean {
  if (!providedToken) return false;

  // 1. Staff Master Token check
  const staffToken = process.env.STAFF_INTAKE_TOKEN;
  if (staffToken && providedToken === staffToken) {
    return true;
  }

  // 2. Parent Download Token check
  const record = getIntakeRecord(intakeId);
  if (!record) return false;

  return record.token === providedToken;
}

export function listIntakesForStaff(): Array<{
  intakeId: string;
  createdAt: string;
  childName: string;
  parentName: string;
  whatsapp: string;
  preferredConsultation: string;
}> {
  ensureDirectoryExists(STORAGE_ROOT);
  const dirs = fs.readdirSync(STORAGE_ROOT);
  const results: Array<any> = [];

  for (const dir of dirs) {
    const record = getIntakeRecord(dir);
    if (record && record.data) {
      results.push({
        intakeId: record.data.intakeId || dir,
        createdAt: record.createdAt,
        childName: record.data.childFullName,
        parentName: record.data.parentFullName,
        whatsapp: record.data.whatsappNumber,
        preferredConsultation: record.data.preferredConsultation,
      });
    }
  }

  // Sort descending by date
  return results.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}
