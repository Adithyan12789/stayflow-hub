import { afterEach, describe, expect, it } from "vitest";
import { listCatalogProperties } from "./repositories";

const previousUrl = process.env.DATABASE_URL;
afterEach(() => {
  if (previousUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = previousUrl;
});

describe("database failure handling", () => {
  it("fails explicitly when PostgreSQL configuration is missing", async () => {
    delete process.env.DATABASE_URL;
    await expect(listCatalogProperties()).rejects.toThrow("DATABASE_URL is required");
  });
});
