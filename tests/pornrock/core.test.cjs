const test = require("node:test");
const assert = require("node:assert/strict");
const {
  detectMimeType,
  licenseCurrent,
  slugify,
  validateContentInput,
} = require("../../lib/pornrock/validation.ts");
const {
  createAgeToken,
  createSessionToken,
  verifyAgeToken,
  verifySessionToken,
} = require("../../lib/pornrock/session.ts");
const { hashPassword, verifyPassword } = require("../../lib/pornrock/password.ts");
const { allowlistedUrl, validTokenEnvironmentName } = require("../../lib/pornrock/provider-url.ts");
const { deniedHostname, isDeniedUrl } = require("../../lib/pornrock/denylist.ts");
const { parseRange } = require("../../lib/pornrock/range.ts");
const { importedContent } = require("../../lib/pornrock/providers.ts");
const data = require("../../lib/pornrock/data/denied-domains.json");

const secret = "test-secret-with-at-least-32-characters";
const account = { email: "admin@example.com", role: "admin" };

function validInput() {
  return {
    title: "Licensed title",
    description: "Description",
    category: "Licensed",
    tags: "One, two, one",
    licenseKind: "licensed",
    licenseHolder: "Rights holder",
    licenseReference: "license-123",
    consentReference: "consent-123",
    rightsConfirmed: true,
    adultsConfirmed: true,
  };
}

test("content validation requires rights and adult evidence", () => {
  const missing = validateContentInput({ title: "x" });
  assert.equal(missing.data, undefined);
  assert.ok(missing.errors.length >= 6);
  const valid = validateContentInput(validInput());
  assert.deepEqual(valid.errors, []);
  assert.equal(valid.data.license.kind, "licensed");
  assert.deepEqual(valid.data.tags, ["one", "two"]);
  const unconfirmed = validateContentInput({ ...validInput(), rightsConfirmed: false, adultsConfirmed: false });
  assert.equal(unconfirmed.data, undefined);
});

test("license expiration and slugs are deterministic", () => {
  assert.equal(licenseCurrent({ kind: "owned", holder: "A", reference: "B", expiresAt: "2020-01-01" }, Date.parse("2026-01-01")), false);
  assert.equal(licenseCurrent({ kind: "owned", holder: "A", reference: "B", expiresAt: "2027-01-01" }, Date.parse("2026-01-01")), true);
  assert.equal(slugify("  Olá, Licensed Title! "), "ola-licensed-title");
});

test("MIME detection uses file signatures", () => {
  assert.equal(detectMimeType(Uint8Array.from([0xff, 0xd8, 0xff, 0x00])), "image/jpeg");
  assert.equal(detectMimeType(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "image/png");
  assert.equal(detectMimeType(new TextEncoder().encode("not a media file")), null);
  const mp4 = new Uint8Array(12);
  mp4.set(new TextEncoder().encode("ftyp"), 4);
  assert.equal(detectMimeType(mp4), "video/mp4");
});

test("session tokens reject tampering, expiration, and wrong purpose", () => {
  const now = Date.parse("2026-01-01T00:00:00Z");
  const token = createSessionToken(account, secret, now, 1000);
  assert.equal(verifySessionToken(token, secret, now + 1)?.email, account.email);
  assert.equal(verifySessionToken(token, secret, now + 1001), null);
  assert.equal(verifySessionToken(`${token}x`, secret, now), null);
  assert.equal(verifySessionToken(createAgeToken(secret, now, 1000), secret, now), null);
  assert.equal(verifyAgeToken(createSessionToken(account, secret, now, 1000), secret, now), false);
  assert.equal(verifyAgeToken(createAgeToken(secret, now, 1000), secret, now + 1), true);
});

test("password hashes verify only the original password", () => {
  const hash = hashPassword("a-long-test-password");
  assert.equal(verifyPassword("a-long-test-password", hash), true);
  assert.equal(verifyPassword("wrong-password", hash), false);
  assert.equal(verifyPassword("a-long-test-password", "invalid"), false);
});

test("provider URLs require HTTPS, an allowlisted origin, and safe token variable names", () => {
  const previous = process.env.PORNROCK_DENYLIST_ENABLED;
  delete process.env.PORNROCK_DENYLIST_ENABLED;
  assert.ok(allowlistedUrl("https://api.example.com/feed", ["https://api.example.com"]));
  assert.equal(allowlistedUrl("http://api.example.com/feed", ["https://api.example.com"]), null);
  assert.equal(allowlistedUrl("https://other.example.com/feed", ["https://api.example.com"]), null);
  assert.equal(allowlistedUrl("https://user:pass@api.example.com/feed", ["https://api.example.com"]), null);
  assert.equal(validTokenEnvironmentName("PORNROCK_PROVIDER_EXAMPLE"), true);
  assert.equal(validTokenEnvironmentName("AWS_SECRET_ACCESS_KEY"), false);
  if (previous === undefined) delete process.env.PORNROCK_DENYLIST_ENABLED;
  else process.env.PORNROCK_DENYLIST_ENABLED = previous;
});

test("denylist matches exact domains and subdomains and overrides allowlist only when enabled", () => {
  const domain = data.domains[0];
  const previous = process.env.PORNROCK_DENYLIST_ENABLED;
  assert.equal(deniedHostname(domain, [domain]), true);
  assert.equal(deniedHostname(`cdn.${domain}`, [domain]), true);
  assert.equal(deniedHostname(`not${domain}`, [domain]), false);
  process.env.PORNROCK_DENYLIST_ENABLED = "false";
  assert.equal(isDeniedUrl(`https://${domain}/path`), false);
  assert.ok(allowlistedUrl(`https://${domain}/path`, [`https://${domain}`]));
  process.env.PORNROCK_DENYLIST_ENABLED = "true";
  assert.equal(isDeniedUrl(`https://${domain}/path`), true);
  assert.equal(allowlistedUrl(`https://${domain}/path`, [`https://${domain}`]), null);
  if (previous === undefined) delete process.env.PORNROCK_DENYLIST_ENABLED;
  else process.env.PORNROCK_DENYLIST_ENABLED = previous;
});

test("range parser supports bounded and suffix ranges and rejects invalid ranges", () => {
  assert.deepEqual(parseRange("bytes=0-99", 1000), { start: 0, end: 99 });
  assert.deepEqual(parseRange("bytes=100-", 1000), { start: 100, end: 999 });
  assert.deepEqual(parseRange("bytes=-100", 1000), { start: 900, end: 999 });
  assert.deepEqual(parseRange("bytes=0-9999", 1000), { start: 0, end: 999 });
  assert.equal(parseRange("bytes=1000-", 1000), null);
  assert.equal(parseRange("bytes=10-5", 1000), null);
  assert.equal(parseRange("bytes=0-1,4-5", 1000), null);
});

test("provider imports remain pending and retain the synchronizing actor", () => {
  const provider = {
    id: "provider-1",
    name: "Official provider",
    endpoint: "https://api.example.com/feed",
    tokenEnv: "PORNROCK_PROVIDER_EXAMPLE",
    enabled: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  };
  const item = importedContent(provider, {
    externalId: "external-1",
    title: "Licensed title",
    description: "Description",
    category: "Licensed",
    tags: ["licensed"],
    canonicalUrl: "https://api.example.com/titles/external-1",
    mediaUrl: "https://api.example.com/media/external-1.mp4",
    mimeType: "video/mp4",
    license: { kind: "licensed", holder: "Rights holder", reference: "license-1" },
    consent: { reference: "consent-1", confirmedAt: "2026-01-01T00:00:00.000Z", allSubjectsAdults: true },
  }, "admin@example.com");
  assert.equal(item.status, "pending");
  assert.equal(item.createdBy, "admin@example.com");
  assert.equal(item.source, "provider");
  assert.equal(item.provider.externalId, "external-1");
});
