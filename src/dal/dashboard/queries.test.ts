import { describe, expect, it } from "vitest";
import type { Tx } from "@/services/drizzle";
import { getDashboardStats } from "@/dal/dashboard/queries";
import { getPurchasingKpis } from "@/dal/module-kpis/queries";

function createStrictSequentialTx(results: unknown[][]): {
  tx: Tx;
  getQueryCount: () => number;
  getMaxInFlight: () => number;
} {
  let inFlight = 0;
  let maxInFlight = 0;
  let queryIndex = 0;

  const executeQuery = async (): Promise<unknown[]> => {
    inFlight += 1;
    maxInFlight = Math.max(maxInFlight, inFlight);
    if (inFlight > 1) {
      inFlight -= 1;
      throw new Error(
        "Calling client.query() when the client is already executing a query is not allowed in pg@9.0",
      );
    }

    const currentIndex = queryIndex;
    queryIndex += 1;

    try {
      // Yield a microtask tick to catch overlapping Promise.all query calls.
      await Promise.resolve();
      return results[currentIndex] ?? [];
    } finally {
      inFlight -= 1;
    }
  };

  type QueryChain = {
    from: () => QueryChain;
    leftJoin: () => QueryChain;
    where: () => QueryChain;
    orderBy: () => QueryChain;
    limit: () => QueryChain;
    groupBy: () => QueryChain;
    then: PromiseLike<unknown[]>["then"];
  };

  const makeChain = (): QueryChain => {
    let pending: Promise<unknown[]> | null = null;
    const run = () => {
      if (!pending) {
        pending = executeQuery();
      }
      return pending;
    };

    const chain: QueryChain = {
      from: () => chain,
      leftJoin: () => chain,
      where: () => chain,
      orderBy: () => chain,
      limit: () => chain,
      groupBy: () => chain,
      then: (onfulfilled, onrejected) => run().then(onfulfilled, onrejected),
    };

    return chain;
  };

  const mockTx = {
    select: () => makeChain(),
  };

  return {
    tx: mockTx as unknown as Tx,
    getQueryCount: () => queryIndex,
    getMaxInFlight: () => maxInFlight,
  };
}

describe("DAL single-tx query serialization", () => {
  it("executes getDashboardStats queries sequentially without overlapping client.query calls", async () => {
    const { tx, getQueryCount, getMaxInFlight } = createStrictSequentialTx([
      [{ total: "1250.50" }],
      [{ total: 3 }],
      [{ total: 4 }],
      [{ total: 12 }],
      [
        {
          id: "inv-1",
          invoiceNumber: "INV-001",
          total: "500.00",
          status: "sent",
          dueDate: "2026-12-31",
          issueDate: "2026-12-01",
          customerName: "Acme Corp",
        },
      ],
    ]);

    const stats = await getDashboardStats(tx, "org-1");

    expect(getMaxInFlight()).toBe(1);
    expect(getQueryCount()).toBe(5);
    expect(stats).toEqual({
      totalRevenue: 1250.5,
      openInvoiceCount: 3,
      openOrderCount: 4,
      productCount: 12,
      recentInvoices: [
        {
          id: "inv-1",
          invoiceNumber: "INV-001",
          customerName: "Acme Corp",
          total: "500.00",
          status: "sent",
          dueDate: "2026-12-31",
          issueDate: "2026-12-01",
        },
      ],
    });
  });

  it("executes getPurchasingKpis queries sequentially without overlapping client.query calls", async () => {
    const { tx, getQueryCount, getMaxInFlight } = createStrictSequentialTx([
      [{ v: "1000.00" }],
      [{ v: "250.00" }],
      [{ v: 2 }],
      [{ v: 5 }],
      [{ v: 8 }],
    ]);

    const kpis = await getPurchasingKpis(tx, "org-1");

    expect(getMaxInFlight()).toBe(1);
    expect(getQueryCount()).toBe(5);
    expect(kpis).toEqual({
      openApBalance: 750,
      overdueBillsCount: 2,
      activePosCount: 5,
      activeVendorsCount: 8,
      totalBilled: 1000,
    });
  });
});
