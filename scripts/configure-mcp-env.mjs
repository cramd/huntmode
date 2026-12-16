#!/usr/bin/env node
/**
 * Interactive HuntMode MCP local env setup.
 * Preserves unrelated .env.local entries. Never logs secret values.
 */
import { createPrivateKey, createPublicKey, createSign, createVerify } from "node:crypto";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const ENV_PATH = join(REPO_ROOT, ".env.local");
const PRIVATE_PEM_PATH = join(homedir(), ".huntmode", "mcp-test", "private.pem");
const PUBLIC_PEM_PATH = join(homedir(), ".huntmode", "mcp-test", "public.pem");

const MCP_KEYS = new Set([
  "MCP_ENABLED",
  "MCP_RESOURCE_URL",
  "MCP_ALLOWED_EMAILS",
  "MCP_ALLOWED_UIDS",
  "MCP_ATTESTATION_ISSUER",
  "MCP_ATTESTATION_AUDIENCE",
  "MCP_ATTESTATION_KID",
  "MCP_ATTESTATION_PRIVATE_KEY",
  "STYTCH_PROJECT_ID",
  "STYTCH_PROJECT_DOMAIN",
  "STYTCH_SECRET",
  "NEXT_PUBLIC_STYTCH_PUBLIC_TOKEN",
  "NEXT_PUBLIC_STYTCH_TAT_PROFILE_ID",
]);

/** @param {string} pem */
function encodePrivateKeyForEnv(pem) {
  const normalized = pem.replace(/\r\n/g, "\n").trim() + "\n";
  return `"${normalized.replace(/\n/g, "\\n").replace(/"/g, '\\"')}"`;
}

/**
 * @param {string} privatePem
 * @param {string} publicPem
 */
function verifyKeyPair(privatePem, publicPem) {
  const privateKey = createPrivateKey(privatePem);
  const publicFromPrivate = createPublicKey(privateKey);
  const publicFromFile = createPublicKey(publicPem);
  const derA = publicFromPrivate.export({ type: "spki", format: "der" });
  const derB = publicFromFile.export({ type: "spki", format: "der" });
  if (!derA.equals(derB)) {
    throw new Error("Private key does not match public.pem");
  }
  const message = Buffer.from("huntmode-mcp-key-check");
  const signature = createSign("RSA-SHA256").update(message).sign(privateKey);
  const valid = createVerify("RSA-SHA256")
    .update(message)
    .verify(publicFromFile, signature);
  if (!valid) {
    throw new Error("RSA sign/verify check failed for key pair");
  }
}

/** @param {string} prompt */
function readSecret(prompt) {
  return new Promise((resolve, reject) => {
    output.write(prompt);
    input.setRawMode(true);
    input.resume();
    input.setEncoding("utf8");
    let value = "";
    const onData = (ch) => {
      if (ch === "\n" || ch === "\r" || ch === "\u0004") {
        input.setRawMode(false);
        input.pause();
        input.removeListener("data", onData);
        output.write("\n");
        resolve(value);
        return;
      }
      if (ch === "\u0003") {
        reject(new Error("Cancelled"));
        return;
      }
      if (ch === "\u007f") {
        value = value.slice(0, -1);
        return;
      }
      value += ch;
    };
    input.on("data", onData);
  });
}

/** @returns {Map<string, string>} */
function parseEnvFile(content) {
  const map = new Map();
  const lines = content.split("\n");
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      i += 1;
      continue;
    }
    const eq = line.indexOf("=");
    if (eq === -1) {
      i += 1;
      continue;
    }
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && !value.endsWith('"')) ||
      (value.startsWith("'") && !value.endsWith("'"))
    ) {
      const quote = value[0];
      const parts = [value];
      i += 1;
      while (i < lines.length && !parts[parts.length - 1].endsWith(quote)) {
        parts.push(lines[i]);
        i += 1;
      }
      value = parts.join("\n");
    }
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    map.set(key, value);
    i += 1;
  }
  return map;
}

/** @param {Map<string, string>} map */
function serializeEnvFile(map) {
  const mcpOrder = [
    "MCP_ENABLED",
    "MCP_RESOURCE_URL",
    "MCP_ALLOWED_EMAILS",
    "MCP_ALLOWED_UIDS",
    "MCP_ATTESTATION_ISSUER",
    "MCP_ATTESTATION_AUDIENCE",
    "MCP_ATTESTATION_KID",
    "MCP_ATTESTATION_PRIVATE_KEY",
    "STYTCH_PROJECT_ID",
    "STYTCH_PROJECT_DOMAIN",
    "STYTCH_SECRET",
    "NEXT_PUBLIC_STYTCH_PUBLIC_TOKEN",
    "NEXT_PUBLIC_STYTCH_TAT_PROFILE_ID",
  ];
  const used = new Set();
  const lines = ["# HuntMode MCP (configure-mcp-env.mjs) — keep MCP_ENABLED=false until ready"];
  for (const key of mcpOrder) {
    if (!map.has(key)) continue;
    used.add(key);
    lines.push(`${key}=${formatEnvValue(key, map.get(key))}`);
  }
  for (const [key, value] of map.entries()) {
    if (used.has(key) || MCP_KEYS.has(key)) continue;
    lines.push(`${key}=${formatEnvValue(key, value)}`);
  }
  return lines.join("\n") + "\n";
}

/** @param {string} key @param {string} value */
function formatEnvValue(key, value) {
  if (key === "MCP_ATTESTATION_PRIVATE_KEY" && value.includes("BEGIN")) {
    return encodePrivateKeyForEnv(value);
  }
  if (/[\s#"'\\]/.test(value)) {
    return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
  }
  return value;
}

/** @param {string} label @param {string | undefined} value */
function statusLine(label, value) {
  const ok = Boolean(value?.trim());
  return `${ok ? "✓" : "✗"} ${label}: ${ok ? "configured" : "missing"}`;
}

async function main() {
  if (!existsSync(PRIVATE_PEM_PATH)) {
    console.error(`Missing private key: ${PRIVATE_PEM_PATH}`);
    process.exit(1);
  }
  if (!existsSync(PUBLIC_PEM_PATH)) {
    console.error(`Missing public key: ${PUBLIC_PEM_PATH}`);
    process.exit(1);
  }

  const privatePem = readFileSync(PRIVATE_PEM_PATH, "utf8");
  const publicPem = readFileSync(PUBLIC_PEM_PATH, "utf8");
  try {
    verifyKeyPair(privatePem, publicPem);
    console.log("✓ RSA key pair verified (private.pem matches public.pem)");
  } catch (err) {
    console.error(`✗ ${err instanceof Error ? err.message : "Key verification failed"}`);
    process.exit(1);
  }

  const envMap = existsSync(ENV_PATH)
    ? parseEnvFile(readFileSync(ENV_PATH, "utf8"))
    : new Map();

  const rl = createInterface({ input, output });

  const stytchProjectId =
    (await rl.question(
      `STYTCH_PROJECT_ID${envMap.has("STYTCH_PROJECT_ID") ? " [keep if empty]" : ""}: `
    )).trim() || envMap.get("STYTCH_PROJECT_ID") || "";

  const stytchDomain =
    (await rl.question(
      `STYTCH_PROJECT_DOMAIN${envMap.has("STYTCH_PROJECT_DOMAIN") ? " [keep if empty]" : ""}: `
    )).trim() || envMap.get("STYTCH_PROJECT_DOMAIN") || "";

  await rl.close();

  const stytchSecretInput = await readSecret(
    "STYTCH_SECRET (hidden, Enter to keep existing): "
  );
  const stytchSecret = stytchSecretInput.trim() || envMap.get("STYTCH_SECRET") || "";

  const rl2 = createInterface({ input, output });
  const publicToken =
    (await rl2.question(
      `NEXT_PUBLIC_STYTCH_PUBLIC_TOKEN${envMap.has("NEXT_PUBLIC_STYTCH_PUBLIC_TOKEN") ? " [keep if empty]" : ""}: `
    )).trim() || envMap.get("NEXT_PUBLIC_STYTCH_PUBLIC_TOKEN") || "";

  const tatProfileId =
    (await rl2.question(
      `NEXT_PUBLIC_STYTCH_TAT_PROFILE_ID${envMap.has("NEXT_PUBLIC_STYTCH_TAT_PROFILE_ID") ? " [keep if empty]" : ""}: `
    )).trim() || envMap.get("NEXT_PUBLIC_STYTCH_TAT_PROFILE_ID") || "";

  const allowedUids =
    (await rl2.question(
      `MCP_ALLOWED_UIDS${envMap.has("MCP_ALLOWED_UIDS") ? " [keep if empty]" : ""}: `
    )).trim() || envMap.get("MCP_ALLOWED_UIDS") || "";

  await rl2.close();

  envMap.set("MCP_ENABLED", "false");
  envMap.set("MCP_RESOURCE_URL", "https://www.huntmode.ca/api/mcp");
  envMap.set("MCP_ALLOWED_EMAILS", "");
  envMap.set("MCP_ATTESTATION_ISSUER", "https://www.huntmode.ca/mcp-attestation");
  envMap.set("MCP_ATTESTATION_AUDIENCE", "stytch-connected-apps");
  envMap.set("MCP_ATTESTATION_KID", "huntmode-mcp-1");
  envMap.set(
    "MCP_ATTESTATION_PRIVATE_KEY",
    privatePem.replace(/\r\n/g, "\n").trim() + "\n"
  );

  if (stytchProjectId) envMap.set("STYTCH_PROJECT_ID", stytchProjectId);
  if (stytchDomain) envMap.set("STYTCH_PROJECT_DOMAIN", stytchDomain);
  if (stytchSecret) envMap.set("STYTCH_SECRET", stytchSecret);
  if (publicToken) envMap.set("NEXT_PUBLIC_STYTCH_PUBLIC_TOKEN", publicToken);
  if (tatProfileId) envMap.set("NEXT_PUBLIC_STYTCH_TAT_PROFILE_ID", tatProfileId);
  if (allowedUids) envMap.set("MCP_ALLOWED_UIDS", allowedUids);

  writeFileSync(ENV_PATH, serializeEnvFile(envMap), { mode: 0o600 });
  try {
    chmodSync(ENV_PATH, 0o600);
  } catch {
    // best-effort on platforms that restrict chmod
  }

  console.log(`\nWrote ${ENV_PATH} (mode 600). MCP remains disabled (MCP_ENABLED=false).`);
  console.log("\nConfiguration status (values hidden):");
  console.log(statusLine("MCP_ENABLED", envMap.get("MCP_ENABLED")));
  console.log(statusLine("MCP_RESOURCE_URL", envMap.get("MCP_RESOURCE_URL")));
  console.log(statusLine("MCP_ALLOWED_UIDS", envMap.get("MCP_ALLOWED_UIDS")));
  console.log(statusLine("MCP_ALLOWED_EMAILS", envMap.get("MCP_ALLOWED_EMAILS") || "(empty ok)"));
  console.log(statusLine("MCP_ATTESTATION_ISSUER", envMap.get("MCP_ATTESTATION_ISSUER")));
  console.log(statusLine("MCP_ATTESTATION_AUDIENCE", envMap.get("MCP_ATTESTATION_AUDIENCE")));
  console.log(statusLine("MCP_ATTESTATION_KID", envMap.get("MCP_ATTESTATION_KID")));
  console.log(statusLine("MCP_ATTESTATION_PRIVATE_KEY", envMap.get("MCP_ATTESTATION_PRIVATE_KEY")));
  console.log(statusLine("STYTCH_PROJECT_ID", envMap.get("STYTCH_PROJECT_ID")));
  console.log(statusLine("STYTCH_PROJECT_DOMAIN", envMap.get("STYTCH_PROJECT_DOMAIN")));
  console.log(statusLine("STYTCH_SECRET", envMap.get("STYTCH_SECRET")));
  console.log(
    statusLine("NEXT_PUBLIC_STYTCH_PUBLIC_TOKEN", envMap.get("NEXT_PUBLIC_STYTCH_PUBLIC_TOKEN"))
  );
  console.log(
    statusLine("NEXT_PUBLIC_STYTCH_TAT_PROFILE_ID", envMap.get("NEXT_PUBLIC_STYTCH_TAT_PROFILE_ID"))
  );
  console.log("\n.env.local is gitignored and excluded from deploy.sh rsync.");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : "Setup failed");
  process.exit(1);
});