import { NextResponse } from "next/server";

import { parseManifest } from "@/lib/manifest";
import { generateProject } from "@/lib/generator";

export async function POST(request: Request) {
  let body: { manifest?: string };
  try {
    body = (await request.json()) as { manifest?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (typeof body.manifest !== "string" || body.manifest.trim().length === 0) {
    return NextResponse.json({ error: "The manifest field is required." }, { status: 400 });
  }

  const result = parseManifest(body.manifest);
  if (!result.manifest) {
    return NextResponse.json({ errors: result.errors, warnings: result.warnings }, { status: 422 });
  }

  const files = generateProject(result.manifest, body.manifest);
  return NextResponse.json({
    manifest: result.manifest,
    warnings: result.warnings,
    files,
  });
}
