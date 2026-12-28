import { createHash, randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { dataDirectory } from "./config";
import { extensionForMime } from "./validation";
import { parseRange } from "./range";
import type { AllowedMimeType, MediaFile } from "./types";

export async function saveMedia(bytes: Buffer, originalName: string, mimeType: AllowedMimeType): Promise<MediaFile> {
  const directory = path.join(dataDirectory(), "uploads");
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const storedName = `${randomUUID()}.${extensionForMime(mimeType)}`;
  await writeFile(path.join(directory, storedName), bytes, { mode: 0o600, flag: "wx" });
  return {
    originalName: path.basename(originalName).replace(/[\r\n"\\/]/g, "_").slice(0, 180) || "media",
    storedName,
    mimeType,
    size: bytes.byteLength,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  };
}

export async function removeMedia(storedName: string): Promise<void> {
  if (!/^[a-f0-9-]+\.(mp4|webm|jpg|png|webp)$/.test(storedName)) return;
  await rm(path.join(dataDirectory(), "uploads", storedName), { force: true });
}

export async function mediaStream(storedName: string, range: string | null) {
  if (!/^[a-f0-9-]+\.(mp4|webm|jpg|png|webp)$/.test(storedName)) throw new Error("Invalid media name.");
  const filePath = path.join(dataDirectory(), "uploads", storedName);
  const info = await stat(filePath);
  if (!info.isFile()) throw new Error("Media not found.");
  const parsed = range ? parseRange(range, info.size) : null;
  if (range && !parsed) return { status: 416, size: info.size, stream: null, start: 0, end: 0 };
  const start = parsed?.start ?? 0;
  const end = parsed?.end ?? Math.max(0, info.size - 1);
  const stream = Readable.toWeb(createReadStream(filePath, { start, end })) as ReadableStream;
  return { status: parsed ? 206 : 200, size: info.size, stream, start, end };
}
