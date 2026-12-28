import { randomBytes, scryptSync } from "node:crypto";

const password = process.env.PORNROCK_PASSWORD || "";
if (password.length < 12) {
  console.error("Set PORNROCK_PASSWORD to a password with at least 12 characters; do not put the password in shell history.");
  process.exit(1);
}
const salt = randomBytes(16);
const hash = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
console.log(["scrypt", "16384", "8", "1", salt.toString("base64url"), hash.toString("base64url")].join("$"));
