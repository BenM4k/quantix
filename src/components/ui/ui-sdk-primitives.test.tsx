// @vitest-environment jsdom
import "@/test/ui-sdk-setup";

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { describe, expect, it, vi } from "vitest";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { mountUiAgentBridge } from "@/lib/ui-agent";

describe("@ui-sdk/react primitives & WebMCP agent readiness", () => {
  it("opens and closes a Dialog via @ui-sdk/react/agent", async () => {
    const agent = createAgent();
    render(
      <Dialog>
        <DialogTrigger>Share Report</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share P&amp;L</DialogTitle>
            <DialogDescription>Invite team members to view.</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );

    const openRes = await act(async () =>
      agent.act({ steps: [{ ref: "Share Report", action: "press" }] }),
    );
    expect(openRes.ok).toBe(true);

    const closeRes = await act(async () =>
      agent.act({ steps: [{ ref: "Close", action: "press" }] }),
    );
    expect(closeRes.ok).toBe(true);
  });

  it("changes Select value cleanly via agent snapshot and setValue", async () => {
    const agent = createAgent();
    const onValueChange = vi.fn();
    const items = [
      { value: "bank_transfer", label: "Bank Transfer" },
      { value: "cash", label: "Cash" },
    ];

    render(
      <Select items={items} defaultValue="bank_transfer" onValueChange={onValueChange}>
        <SelectTrigger aria-label="Payment method">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
          <SelectItem value="cash">Cash</SelectItem>
        </SelectContent>
      </Select>,
    );

    const found = await agent.query({ kind: "select", text: "Payment method" });
    expect(Array.isArray(found)).toBe(true);
    if (!Array.isArray(found)) throw new Error("Expected array result");
    expect(found.length).toBeGreaterThan(0);

    const result = await act(async () =>
      agent.act({
        steps: [{ ref: found[0].ref, action: "setValue", args: ["cash"] }],
      }),
    );
    expect(result.ok).toBe(true);

    await waitFor(() => {
      expect(onValueChange).toHaveBeenCalledWith("cash", expect.anything());
    });
  });

  it("keeps SelectContent scoped to anchor width when nested inside Field", async () => {
    const items = [
      { value: "USD", label: "USD — US Dollar ($)" },
      { value: "CDF", label: "CDF — Congolese Franc (FC)" },
    ];

    render(
      <Field>
        <FieldLabel htmlFor="currency-select">Base Currency</FieldLabel>
        <Select items={items} defaultValue="USD">
          <SelectTrigger id="currency-select" aria-label="Base Currency">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="USD">USD — US Dollar ($)</SelectItem>
            <SelectItem value="CDF">CDF — Congolese Franc (FC)</SelectItem>
          </SelectContent>
        </Select>
      </Field>,
    );

    const trigger = screen.getByRole("combobox", { name: /Base Currency/i });
    await act(async () => {
      fireEvent.click(trigger);
    });

    await waitFor(() => {
      const contentEl = document.querySelector('[data-slot="select-content"]');
      expect(contentEl).toBeTruthy();
      expect(contentEl?.className).toContain("w-(--anchor-width)");
      expect(contentEl?.className).not.toContain("w-full");
    });

    const fieldEl = document.querySelector('[data-slot="field"]');
    expect(fieldEl?.className).not.toContain("*:w-full");
    expect(fieldEl?.className).toContain("[&>:not([popover]):not(.sr-only)]:w-full");
  });

  it("triggers confirm flow cleanly in AlertDialog with data-agent-confirm", async () => {
    const allow = vi.fn(() => true);
    const agent = createAgent({ allow });
    const onVoid = vi.fn();

    render(
      <AlertDialog>
        <AlertDialogTrigger>Void Invoice</AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Void INV-001?</AlertDialogTitle>
            <AlertDialogDescription>Reverses GL entries.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction data-agent-confirm="Void INV-001 permanently" action={onVoid}>
              Confirm Void
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>,
    );

    await act(async () =>
      agent.act({ steps: [{ ref: "Void Invoice", action: "press" }] }),
    );
    const res = await act(async () =>
      agent.act({ steps: [{ ref: "Confirm Void", action: "press" }] }),
    );
    expect(res).toMatchObject({ ok: true });
    expect(allow).toHaveBeenCalled();

    await waitFor(() => {
      expect(onVoid).toHaveBeenCalledTimes(1);
    });
  });

  it("registers and cleans up WebMCP tools when document.modelContext exists", async () => {
    const tools = new Map<string, { name: string; execute: (input: object) => unknown }>();
    let aborted = 0;

    Object.defineProperty(document, "modelContext", {
      configurable: true,
      value: {
        registerTool: vi.fn(
          async (
            tool: { name: string; execute: (input: object) => unknown },
            opts?: { signal?: AbortSignal },
          ) => {
            tools.set(tool.name, tool);
            opts?.signal?.addEventListener("abort", () => {
              aborted += 1;
              tools.delete(tool.name);
            });
          },
        ),
      },
    });

    const cleanup = mountUiAgentBridge();
    expect(tools.has("snapshot")).toBe(true);
    expect(tools.has("query")).toBe(true);
    expect(tools.has("act")).toBe(true);

    const snapshot = await tools.get("snapshot")!.execute({});
    expect(Array.isArray(snapshot)).toBe(true);

    cleanup();
    expect(tools.size).toBe(0);
    expect(aborted).toBe(3);

    delete (document as unknown as { modelContext?: unknown }).modelContext;
  });
});
