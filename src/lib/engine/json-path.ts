export function readJsonPath(raw: string, path: string): string {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error("That measure did not receive JSON.");
  }

  const trimmed = path.trim();
  if (!trimmed) {
    return typeof value === "string" ? value : JSON.stringify(value, null, 2);
  }

  for (const part of trimmed.split(".")) {
    if (value === null || value === undefined) {
      throw new Error(`Nothing lives at ${trimmed}.`);
    }
    if (Array.isArray(value)) {
      const index = Number(part);
      if (!Number.isInteger(index) || index < 0 || index >= value.length) {
        throw new Error(`Nothing lives at ${trimmed}.`);
      }
      value = value[index];
      continue;
    }
    if (typeof value !== "object") {
      throw new Error(`Nothing lives at ${trimmed}.`);
    }
    value = (value as Record<string, unknown>)[part];
  }

  if (value === undefined) {
    throw new Error(`Nothing lives at ${trimmed}.`);
  }
  return typeof value === "string" ? value : JSON.stringify(value, null, 2);
}
