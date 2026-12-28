import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const repository = "zhongyang/porn-site-list";
const root = process.cwd();

function readRepositoryFile(file) {
  const result = JSON.parse(execFileSync("gh", ["api", `repos/${repository}/contents/${file}`], { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 }));
  return { ...result, text: Buffer.from(result.content, "base64").toString("utf8") };
}

function normalizeDomain(value) {
  if (typeof value !== "string") return null;
  const domain = value.trim().toLowerCase().replace(/^\*\./, "").replace(/\.$/, "");
  if (!domain.includes(".") || !/^[a-z0-9.-]+$/.test(domain) || domain.includes("..")) return null;
  if (domain.split(".").some((label) => !label || label.startsWith("-") || label.endsWith("-"))) return null;
  return domain;
}

const source = readRepositoryFile("sites.json");
const license = readRepositoryFile("LICENSE");
const entries = JSON.parse(source.text);
const domains = [...new Set(entries.flatMap((entry) => [normalizeDomain(entry.domain), normalizeDomain(entry.parent_domain)]).filter(Boolean))].sort();
const destination = path.join(root, "lib", "pornrock", "data");
mkdirSync(destination, { recursive: true });
writeFileSync(path.join(destination, "denied-domains.json"), `${JSON.stringify({
  source: `https://github.com/${repository}`,
  sourceBlobSha: source.sha,
  importedAt: new Date().toISOString(),
  license: "MIT",
  domains,
}, null, 2)}\n`);
writeFileSync(path.join(destination, "LICENSE-porn-site-list.txt"), license.text);
console.log(`Imported ${domains.length} denied domains from ${source.sha}.`);
