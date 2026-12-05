import crypto from "node:crypto";
import path from "node:path";
import { mkdir, readFile, writeFile } from "node:fs/promises";

export const MAX_EVIDENCE_FILES = 5;
export const MAX_EVIDENCE_FILE_SIZE = 10 * 1024 * 1024; // 10 MB per file

// MIME type -> allowed file extensions
const ALLOWED_MIME: Record<string, string[]> = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "image/gif": ["gif"],
  "image/heic": ["heic"],
  "image/heif": ["heif"],
  "video/mp4": ["mp4"],
  "video/quicktime": ["mov"],
  "video/webm": ["webm"],
  "application/pdf": ["pdf"],
  "text/plain": ["txt"],
  "application/msword": ["doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ["docx"],
  "application/vnd.ms-excel": ["xls"],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ["xlsx"],
};

const EXTENSION_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  heic: "image/heic",
  heif: "image/heif",
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
  pdf: "application/pdf",
  txt: "text/plain",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

export function evidenceRoot(): string {
  return path.resolve(process.env.EVIDENCE_DIR || path.join(process.cwd(), "storage", "evidence"));
}

export function sanitizeOriginalName(name: string): string {
  const base = path.basename(String(name || "")).replace(/[\u0000-\u001F<>:"/\\|?*]/g, "_").trim();
  return (base || "file").slice(0, 200);
}

export function resolveMimeType(fileName: string, declared: string): string | null {
  const clean = String(declared || "").toLowerCase().split(";")[0].trim();
  const ext = path.extname(fileName).slice(1).toLowerCase();

  if (clean && ALLOWED_MIME[clean]) {
    if (!ext || ALLOWED_MIME[clean].includes(ext)) return clean;
  }

  return EXTENSION_MIME[ext] || null;
}

export type StoredEvidence = {
  originalName: string;
  mimeType: string;
  size: number;
  storageKey: string;
};

export function validateEvidenceFile(file: File): { originalName: string; mimeType: string } {
  if (!file || file.size <= 0) throw new Error("empty_file");
  if (file.size > MAX_EVIDENCE_FILE_SIZE) throw new Error("file_too_large");

  const originalName = sanitizeOriginalName(file.name);
  const mimeType = resolveMimeType(originalName, file.type);
  if (!mimeType) throw new Error("unsupported_file");

  return { originalName, mimeType };
}

export async function saveEvidenceFile(reportId: string, file: File): Promise<StoredEvidence> {
  const { originalName, mimeType } = validateEvidenceFile(file);

  const ext = ALLOWED_MIME[mimeType][0];
  const safeReportId = reportId.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!safeReportId) throw new Error("invalid_report");

  const storedName = `${crypto.randomUUID()}.${ext}`;
  const directory = path.join(evidenceRoot(), safeReportId);
  await mkdir(directory, { recursive: true });

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(directory, storedName), buffer, { flag: "wx" });

  return {
    originalName,
    mimeType,
    size: file.size,
    storageKey: `${safeReportId}/${storedName}`,
  };
}

export async function readEvidenceFile(storageKey: string): Promise<Buffer> {
  const root = evidenceRoot();
  const fullPath = path.resolve(root, storageKey);
  if (!fullPath.startsWith(`${root}${path.sep}`)) throw new Error("invalid_path");
  return readFile(fullPath);
}
