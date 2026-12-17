import { describe, it, expect } from "vitest";
import { highlightLines } from "./highlight";

describe("highlightLines", () => {
  it("splits code into lines", () => {
    const lines = highlightLines("a\nb\n", "plaintext");
    expect(lines.map((l) => l.map((t) => t.text).join(""))).toEqual(["a", "b", ""]);
  });

  it("marks tokens with highlight classes for a supported language", () => {
    const [line] = highlightLines('const a = "x";', "javascript");
    expect(line.map((t) => t.text).join("")).toBe('const a = "x";');
    expect(line.find((t) => t.text === "const")?.classes).toContain("tok-keyword");
    expect(line.find((t) => t.text === '"x"')?.classes).toContain("tok-string");
  });

  it("matches the language case-insensitively", () => {
    const [line] = highlightLines("const a = 1", "JavaScript");
    expect(line.find((t) => t.text === "const")?.classes).toContain("tok-keyword");
  });

  it("returns plain tokens for a language without a parser", () => {
    expect(highlightLines("echo hi", "bash")).toEqual([[{ text: "echo hi", classes: "" }]]);
  });
});
