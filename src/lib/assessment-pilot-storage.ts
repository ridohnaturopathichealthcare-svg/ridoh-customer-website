import { createHash, randomUUID } from "node:crypto";
import { link, mkdir, unlink, writeFile } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import type { PilotCase } from "./assessment-pilot";

export async function savePilotCase(directory: string | undefined, pilotCase: PilotCase): Promise<void> {
  if (!directory || !isAbsolute(directory) || /^[\\/]{2}/.test(directory)) {
    throw new Error("A local absolute pilot storage directory is required.");
  }

  const key = createHash("sha256").update(pilotCase.queueEntry.reference).digest("hex");
  const destination = join(directory, `${key}.json`);
  const temporary = join(directory, `.${key}-${randomUUID()}.tmp`);
  await mkdir(directory, { recursive: true, mode: 0o700 });

  await writeFile(temporary, JSON.stringify(pilotCase), { flag: "wx", mode: 0o600 });
  try {
    // Publish both artifacts together. A hard link fails if another writer already won.
    await link(temporary, destination);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  } finally {
    await unlink(temporary).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "ENOENT") throw error;
    });
  }
}
