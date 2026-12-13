import { beforeEach, describe, expect, it, vi } from "vitest";
import { Err, Ok } from "@/lib/server-utils";

const mockExecute = vi.fn();
const mockTransaction = vi.fn();

vi.mock("@/services/drizzle", () => ({
  db: {
    transaction: (...args: unknown[]) => mockTransaction(...args),
  },
}));

import { withTenantTransaction } from "@/lib/tenant-context";

describe("withTenantTransaction", () => {
  beforeEach(() => {
    mockExecute.mockReset();
    mockTransaction.mockReset();
    mockExecute.mockResolvedValue(undefined);
  });

  it("throws immediately when organizationId is empty without opening a transaction", async () => {
    await expect(
      withTenantTransaction("", async () => Ok("never")),
    ).rejects.toThrow("withTenantTransaction: organizationId is required");

    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it("sets app.organization_id via SET LOCAL and commits when fn returns Ok", async () => {
    let committed = false;
    mockTransaction.mockImplementation(
      async (cb: (tx: { execute: typeof mockExecute }) => Promise<unknown>) => {
        const res = await cb({ execute: mockExecute });
        committed = true;
        return res;
      },
    );

    const result = await withTenantTransaction("org-123", async () =>
      Ok({ id: "inv-1" }),
    );

    expect(mockExecute).toHaveBeenCalledTimes(1);
    expect(committed).toBe(true);
    expect(result).toEqual({ ok: true, value: { id: "inv-1" } });
  });

  it("rolls back the DB transaction when fn returns Err and returns the Err cleanly", async () => {
    let committed = false;
    let rolledBack = false;

    mockTransaction.mockImplementation(
      async (cb: (tx: { execute: typeof mockExecute }) => Promise<unknown>) => {
        try {
          const res = await cb({ execute: mockExecute });
          committed = true;
          return res;
        } catch (err) {
          rolledBack = true;
          throw err;
        }
      },
    );

    const result = await withTenantTransaction("org-123", async () =>
      Err({ code: "CLOSED_OR_MISSING_PERIOD", message: "Period closed" }),
    );

    expect(committed).toBe(false);
    expect(rolledBack).toBe(true);
    expect(result).toEqual({
      ok: false,
      error: { code: "CLOSED_OR_MISSING_PERIOD", message: "Period closed" },
    });
  });

  it("re-throws unexpected DB exceptions instead of swallowing them", async () => {
    mockTransaction.mockImplementation(
      async (cb: (tx: { execute: typeof mockExecute }) => Promise<unknown>) =>
        cb({ execute: mockExecute }),
    );

    await expect(
      withTenantTransaction("org-123", async () => {
        throw new Error("connection lost");
      }),
    ).rejects.toThrow("connection lost");
  });
});
