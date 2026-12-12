import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AiSearch } from "@/components/ai-search";
import { FilterBar } from "@/components/filter-bar";
import { LanguageSwitcher } from "@/components/language-switcher";
import { LangProvider } from "@/hooks/use-lang";

/**
 * The search panel: Enter in the sentence search must be the search itself and
 * never reach the language switch beside it, and the filter form no longer
 * shows the "furnished only" toggle while a furnished link keeps working.
 */

const { navigate, parseSentence } = vi.hoisted(() => ({
  navigate: vi.fn(),
  parseSentence: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigate,
}));

vi.mock("@/lib/ai.functions", () => ({
  parseSearchSentence: parseSentence,
}));

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

function renderPanel(node: React.ReactNode) {
  return render(<LangProvider>{node}</LangProvider>);
}

describe("Enter in the sentence search", () => {
  it("submits the sentence and leaves the language switch untouched", async () => {
    navigate.mockReset();
    parseSentence.mockReset();
    parseSentence.mockResolvedValue({
      ok: true,
      filters: { city: "Berlin", district: "Mitte", type: "studio" },
    });

    renderPanel(
      <>
        <LanguageSwitcher />
        <AiSearch current={{}} />
      </>,
    );

    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "미테 원룸" } });

    // A prevented keydown is what keeps Enter from being handed to any other
    // control, so the event must come back as prevented.
    expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(false);

    await waitFor(() => {
      expect(parseSentence).toHaveBeenCalledWith({ data: { text: "미테 원룸" } });
    });
    expect(parseSentence).toHaveBeenCalledTimes(1);

    expect(navigate).toHaveBeenCalledTimes(1);
    const call = navigate.mock.calls[0]?.[0] as { to: string; search: () => unknown };
    expect(call.to).toBe("/");
    expect(call.search()).toEqual({ city: "Berlin", district: "Mitte", type: "studio" });

    // The language switch never took the key: its list stayed closed.
    expect(screen.getByRole("button", { name: /language/i })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("leaves a composing Enter to the IME", () => {
    navigate.mockReset();
    parseSentence.mockReset();

    renderPanel(<AiSearch current={{}} />);
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "미테" } });

    fireEvent.keyDown(input, { key: "Enter", isComposing: true });

    expect(parseSentence).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it("keeps the language buttons from ever submitting a form", () => {
    renderPanel(<LanguageSwitcher />);

    for (const button of screen.getAllByRole("button")) {
      expect(button).toHaveAttribute("type", "button");
    }
  });
});

describe("the filter form", () => {
  it("no longer offers the furnished-only toggle", () => {
    renderPanel(<FilterBar filters={{}} />);

    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByText(/Furnished/i)).toBeNull();
  });

  it("keeps a furnished criterion that arrived in a link", () => {
    navigate.mockReset();
    renderPanel(<FilterBar filters={{ city: "Berlin", furn: true }} />);

    fireEvent.click(screen.getByRole("button", { name: "Show rooms" }));

    expect(navigate).toHaveBeenCalledTimes(1);
    const call = navigate.mock.calls[0]?.[0] as { to: string; search: () => unknown };
    expect(call.search()).toEqual({ city: "Berlin", furn: true });
  });
});
