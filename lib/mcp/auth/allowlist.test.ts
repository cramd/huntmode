import { afterEach, describe, expect, it } from "vitest";
import {
  isEmailAllowlisted,
  isMcpUserAllowlisted,
  isUidAllowlisted,
} from "@/lib/mcp/auth/allowlist";

const originalEnv = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnv };
});

describe("allowlist", () => {
  it("allows uid when listed with exact case", () => {
    process.env.MCP_ALLOWED_UIDS = "AbCdEfGhiJkLmNoPqRsT1uV2w3";
    expect(isUidAllowlisted("AbCdEfGhiJkLmNoPqRsT1uV2w3")).toBe(true);
    expect(isUidAllowlisted("abcdefghijklmnopqrst1uv2w3")).toBe(false);
    expect(isUidAllowlisted("abcdefghijklmnopqrst1uV2w3")).toBe(false);
  });

  it("keeps differently cased uids distinct in the allowlist", () => {
    process.env.MCP_ALLOWED_UIDS = "UidCaseA,uidcasea";
    expect(isUidAllowlisted("UidCaseA")).toBe(true);
    expect(isUidAllowlisted("uidcasea")).toBe(true);
    expect(isUidAllowlisted("UIDCASEA")).toBe(false);
  });

  it("allows email when listed", () => {
    process.env.MCP_ALLOWED_EMAILS = "me@example.com";
    expect(isEmailAllowlisted("Me@Example.com")).toBe(true);
    expect(isEmailAllowlisted("other@example.com")).toBe(false);
  });

  it("combines uid and email for mcp user", () => {
    process.env.MCP_ALLOWED_UIDS = "";
    process.env.MCP_ALLOWED_EMAILS = "a@b.com";
    expect(isMcpUserAllowlisted("uid1", "a@b.com")).toBe(true);
    expect(isMcpUserAllowlisted("uid1", "x@y.com")).toBe(false);
  });

  it("denies when no allowlist configured", () => {
    delete process.env.MCP_ALLOWED_UIDS;
    delete process.env.MCP_ALLOWED_EMAILS;
    expect(isMcpUserAllowlisted("u", "a@b.com")).toBe(false);
  });
});