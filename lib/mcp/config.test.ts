import { afterEach, describe, expect, it } from "vitest";
import { isMcpEnabled } from "@/lib/mcp/config";

const envBackup = { ...process.env };

afterEach(() => {
  process.env = { ...envBackup };
});

describe("isMcpEnabled", () => {
  it("defaults to disabled unless explicitly true", () => {
    delete process.env.MCP_ENABLED;
    expect(isMcpEnabled()).toBe(false);
    process.env.MCP_ENABLED = "false";
    expect(isMcpEnabled()).toBe(false);
    process.env.MCP_ENABLED = "true";
    expect(isMcpEnabled()).toBe(true);
  });
});