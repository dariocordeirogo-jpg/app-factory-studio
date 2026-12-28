import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { dataDirectory } from "./config";
import type { AuditEntry, ContentItem, Database, ProviderConfig } from "./types";

const EMPTY_DATABASE: Database = { version: 1, items: [], providers: [], audit: [] };
let mutationQueue: Promise<void> = Promise.resolve();

function databasePath(): string {
  return path.join(dataDirectory(), "db.json");
}

export async function readDatabase(): Promise<Database> {
  try {
    const raw = await readFile(databasePath(), "utf8");
    const parsed = JSON.parse(raw) as Database;
    if (parsed.version !== 1 || !Array.isArray(parsed.items) || !Array.isArray(parsed.providers) || !Array.isArray(parsed.audit)) {
      throw new Error("Invalid PornRock database format.");
    }
    return parsed;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return structuredClone(EMPTY_DATABASE);
    throw error;
  }
}

async function writeDatabase(database: Database): Promise<void> {
  const directory = dataDirectory();
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const temporary = path.join(directory, `db-${process.pid}-${randomUUID()}.tmp`);
  await writeFile(temporary, `${JSON.stringify(database, null, 2)}\n`, { mode: 0o600 });
  await rename(temporary, databasePath());
}

export function updateDatabase<T>(mutation: (database: Database) => T | Promise<T>): Promise<T> {
  const result = mutationQueue.then(async () => {
    const database = await readDatabase();
    const value = await mutation(database);
    await writeDatabase(database);
    return value;
  });
  mutationQueue = result.then(() => undefined, () => undefined);
  return result;
}

export function audit(
  database: Database,
  actor: string,
  action: string,
  summary: string,
  targetId?: string,
): AuditEntry {
  const entry: AuditEntry = {
    id: randomUUID(),
    at: new Date().toISOString(),
    actor,
    action,
    summary,
    ...(targetId ? { targetId } : {}),
  };
  database.audit.unshift(entry);
  database.audit = database.audit.slice(0, 1000);
  return entry;
}

export async function findItem(id: string): Promise<ContentItem | null> {
  const database = await readDatabase();
  return database.items.find((item) => item.id === id) ?? null;
}

export async function findProvider(id: string): Promise<ProviderConfig | null> {
  const database = await readDatabase();
  return database.providers.find((provider) => provider.id === id) ?? null;
}
