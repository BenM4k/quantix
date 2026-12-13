import { beforeEach, describe, expect, it, vi } from "vitest";

const mockTxExecute = vi.fn();
const mockDbTransaction = vi.fn();
const mockCreateJournalEntry = vi.fn();
const mockGetJournalEntryWithLinesById = vi.fn();
const mockGetJournalEntryByIdempotencyKey = vi.fn();
const mockGetReversalForEntry = vi.fn();
const mockGetOpenPeriodForDate = vi.fn();
const mockGetLedgerAccountById = vi.fn();
const mockGetNextSequenceNumber = vi.fn();
const mockInsertAuditLog = vi.fn();

vi.mock("@/services/drizzle", () => ({
  db: {
    transaction: (...args: unknown[]) => mockDbTransaction(...args),
  },
}));
vi.mock("@/dal/journal-entry/mutations", () => ({
  createJournalEntry: (...args: unknown[]) => mockCreateJournalEntry(...args),
}));
vi.mock("@/dal/journal-entry/queries", () => ({
  getJournalEntryWithLinesById: (...args: unknown[]) => mockGetJournalEntryWithLinesById(...args),
  getJournalEntryByIdempotencyKey: (...args: unknown[]) => mockGetJournalEntryByIdempotencyKey(...args),
  getReversalForEntry: (...args: unknown[]) => mockGetReversalForEntry(...args),
  calculateAccountBalance: vi.fn(),
}));
vi.mock("@/dal/audit/mutations", () => ({
  insertAuditLog: (...args: unknown[]) => mockInsertAuditLog(...args),
}));
vi.mock("@/dal/fiscal-period/queries", () => ({
  getOpenPeriodForDate: (...args: unknown[]) => mockGetOpenPeriodForDate(...args),
}));
vi.mock("@/dal/ledger-account/queries", () => ({
  getLedgerAccountById: (...args: unknown[]) => mockGetLedgerAccountById(...args),
}));
vi.mock("@/dal/numbering-sequence/mutations", () => ({
  getNextSequenceNumber: (...args: unknown[]) => mockGetNextSequenceNumber(...args),
}));

import {
  createJournalEntryService,
  reverseJournalEntryService,
} from "@/services/accounting/journal-entry.service";

describe("journal-entry.service", () => {
  beforeEach(() => {
    for (const fn of [
      mockTxExecute,
      mockDbTransaction,
      mockCreateJournalEntry,
      mockGetJournalEntryWithLinesById,
      mockGetJournalEntryByIdempotencyKey,
      mockGetReversalForEntry,
      mockGetOpenPeriodForDate,
      mockGetLedgerAccountById,
      mockGetNextSequenceNumber,
      mockInsertAuditLog,
    ]) {
      fn.mockReset();
    }
    mockInsertAuditLog.mockResolvedValue({});
    mockTxExecute.mockResolvedValue(undefined);
    mockDbTransaction.mockImplementation(
      async (cb: (tx: { execute: typeof mockTxExecute }) => Promise<unknown>) =>
        cb({ execute: mockTxExecute }),
    );
  });

  it("denies staff from creating or reversing journal entries", async () => {
    const createRes = await createJournalEntryService(
      "org-1",
      {
        entryDate: "2026-08-01",
        description: "Test",
        lines: [
          { accountId: "a1", debit: 100, credit: 0 },
          { accountId: "a2", debit: 0, credit: 100 },
        ],
      },
      "user-1",
      "staff",
    );
    const reverseRes = await reverseJournalEntryService("org-1", "je-1", "Fix", "user-1", "staff");

    expect(createRes.ok).toBe(false);
    if (!createRes.ok) expect(createRes.error.code).toBe("FORBIDDEN");
    expect(reverseRes.ok).toBe(false);
    if (!reverseRes.ok) expect(reverseRes.error.code).toBe("FORBIDDEN");
    expect(mockDbTransaction).not.toHaveBeenCalled();
  });

  it("rejects unbalanced journal entries", async () => {
    const res = await createJournalEntryService(
      "org-1",
      {
        entryDate: "2026-08-01",
        description: "Unbalanced",
        lines: [
          { accountId: "a1", debit: 100, credit: 0 },
          { accountId: "a2", debit: 0, credit: 90 },
        ],
      },
      "user-1",
      "accountant",
    );

    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("UNBALANCED_ENTRY");
  });

  it("rejects lines that have both debit and credit positive or both zero", async () => {
    const bothPositive = await createJournalEntryService(
      "org-1",
      {
        entryDate: "2026-08-01",
        description: "Invalid line",
        lines: [
          { accountId: "a1", debit: 50, credit: 50 },
          { accountId: "a2", debit: 0, credit: 0 },
        ],
      },
      "user-1",
      "accountant",
    );

    expect(bothPositive.ok).toBe(false);
    if (!bothPositive.ok) expect(bothPositive.error.code).toBe("INVALID_LINE_SIDE");
  });

  it("rejects posting into a closed or missing fiscal period", async () => {
    mockGetOpenPeriodForDate.mockResolvedValue(null);

    const res = await createJournalEntryService(
      "org-1",
      {
        entryDate: "2025-01-15",
        description: "Closed period",
        lines: [
          { accountId: "a1", debit: 100, credit: 0 },
          { accountId: "a2", debit: 0, credit: 100 },
        ],
      },
      "user-1",
      "accountant",
    );

    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("CLOSED_OR_MISSING_PERIOD");
  });

  it("rejects inactive or unknown GL accounts", async () => {
    mockGetOpenPeriodForDate.mockResolvedValue({ id: "p-1", status: "open" });
    mockGetLedgerAccountById
      .mockResolvedValueOnce({ id: "a1", isActive: true })
      .mockResolvedValueOnce({ id: "a2", isActive: false });

    const res = await createJournalEntryService(
      "org-1",
      {
        entryDate: "2026-08-01",
        description: "Inactive account",
        lines: [
          { accountId: "a1", debit: 100, credit: 0 },
          { accountId: "a2", debit: 0, credit: 100 },
        ],
      },
      "user-1",
      "accountant",
    );

    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("INVALID_ACCOUNT");
  });

  it("creates offsetting reversal with reversalOfEntryId and blocks double-reversals", async () => {
    mockGetJournalEntryWithLinesById.mockResolvedValue({
      id: "je-orig",
      entryNumber: "JE-0001",
      sourceId: null,
      lines: [
        { ledgerAccountId: "a1", debit: "250.00", credit: "0.00", description: "Cash" },
        { ledgerAccountId: "a2", debit: "0.00", credit: "250.00", description: "Revenue" },
      ],
    });
    mockGetReversalForEntry.mockResolvedValueOnce(null);
    mockGetOpenPeriodForDate.mockResolvedValue({ id: "p-1", status: "open" });
    mockGetLedgerAccountById.mockResolvedValue({ id: "a1", isActive: true });
    mockGetNextSequenceNumber.mockResolvedValue("JE-0002");
    mockCreateJournalEntry.mockResolvedValue({ id: "je-rev", entryNumber: "JE-0002", lines: [] });

    const res = await reverseJournalEntryService(
      "org-1",
      "je-orig",
      "Duplicate entry",
      "user-1",
      "accountant",
    );

    expect(res.ok).toBe(true);
    expect(mockCreateJournalEntry).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        reversalOfEntryId: "je-orig",
        lines: [
          expect.objectContaining({ ledgerAccountId: "a1", debit: "0", credit: "250" }),
          expect.objectContaining({ ledgerAccountId: "a2", debit: "250", credit: "0" }),
        ],
      }),
    );

    mockGetReversalForEntry.mockResolvedValueOnce({ id: "je-rev", entryNumber: "JE-0002" });
    const dupRes = await reverseJournalEntryService(
      "org-1",
      "je-orig",
      "Second attempt",
      "user-1",
      "accountant",
    );
    expect(dupRes.ok).toBe(false);
    if (!dupRes.ok) expect(dupRes.error.code).toBe("ALREADY_REVERSED");
  });
});
