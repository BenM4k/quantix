// @vitest-environment jsdom
import "@/test/ui-sdk-setup";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockSetTheme = vi.fn();

vi.mock("next-themes", () => ({
  useTheme: () => ({
    resolvedTheme: "dark",
    setTheme: mockSetTheme,
  }),
}));

import { ThemeToggle } from "@/components/ThemeToggle";

describe("ThemeToggle", () => {
  beforeEach(() => {
    mockSetTheme.mockReset();
  });

  it("renders accessible toggle button and switches theme on click", () => {
    render(<ThemeToggle />);

    const button = screen.getByRole("button", { name: "Switch to light mode" });
    expect(button).toBeDefined();

    fireEvent.click(button);
    expect(mockSetTheme).toHaveBeenCalledWith("light");
  });
});
