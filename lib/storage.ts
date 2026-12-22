import { Files } from "files-sdk";
import { neon, type NeonAdapter } from "files-sdk/neon";

/** Must match the bucket declared in neon.ts. */
export const BUCKET = "uploads";

const globalForFiles = globalThis as unknown as {
  __neonFiles?: Files<NeonAdapter>;
};

/**
 * Files SDK configured with Neon's adapter. It reads the branch's
 * AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_ENDPOINT_URL_S3, and
 * AWS_REGION environment variables injected by `neon deploy` / `neon env pull`.
 */
export function getFiles(): Files<NeonAdapter> {
  if (!globalForFiles.__neonFiles) {
    if (
      !process.env.AWS_ENDPOINT_URL_S3 ||
      !process.env.AWS_ACCESS_KEY_ID ||
      !process.env.AWS_SECRET_ACCESS_KEY
    ) {
      throw new Error("Neon Object Storage env vars (AWS_*) are not set");
    }
    globalForFiles.__neonFiles = new Files({
      adapter: neon({ bucket: BUCKET }),
    });
  }
  return globalForFiles.__neonFiles;
}

export async function deleteObject(objectKey: string): Promise<void> {
  try {
    await getFiles().delete(objectKey);
  } catch (error) {
    // The row is already gone; log a failed cleanup rather than failing the request.
    console.error(`Failed to delete object ${objectKey}`, error);
  }
}
