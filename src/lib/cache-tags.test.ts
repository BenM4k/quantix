import { describe, expect, it } from "vitest";
import { CACHE_TAGS } from "@/lib/cache-tags";

describe("CACHE_TAGS", () => {
  it("generates tenant-scoped tags within Next.js 256-character limit", () => {
    const orgId = "org_01JABCXYZ123456";
    const tags = Object.values(CACHE_TAGS).map((builder) => builder(orgId));

    expect(new Set(tags).size).toBe(tags.length);
    for (const tag of tags) {
      expect(tag).toContain(orgId);
      expect(tag.length).toBeLessThanOrEqual(256);
    }
  });
});
