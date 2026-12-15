import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("read-only MCP tools", () => {
  it("registers only tools annotated readOnlyHint", () => {
    const source = readFileSync(
      join(process.cwd(), "lib/mcp/tools/register-tools.ts"),
      "utf8"
    );
    const registerBlocks = source.split("server.registerTool(").slice(1);
    expect(registerBlocks.length).toBeGreaterThan(0);
    expect(source).toMatch(/readOnlyHint:\s*true/);
    for (const block of registerBlocks) {
      expect(block).toMatch(/annotations:\s*readOnly/);
    }
    expect(source).not.toMatch(/destructiveHint:\s*true/);
  });
});