import { describe, expect, it } from "vitest";
import { readJsonPath } from "./json-path";

describe("readJsonPath", () => {
  it("reads a nested key", () => {
    expect(readJsonPath('{"card":{"title":"Night market"}}', "card.title")).toBe(
      "Night market",
    );
  });

  it("reads an array index", () => {
    expect(readJsonPath('{"tags":["draft","rehearsal"]}', "tags.1")).toBe(
      "rehearsal",
    );
  });

  it("rejects missing JSON", () => {
    expect(() => readJsonPath("not json", "title")).toThrow(/JSON/);
  });
});
