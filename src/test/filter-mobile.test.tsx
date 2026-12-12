import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FilterBar } from "@/components/filter-bar";
import { LangProvider } from "@/hooks/use-lang";

/**
 * The phone's filter panel is a portalled sheet, so it sits outside the little
 * wrapper around the filter button. It must stay open while the visitor works
 * inside it — tapping the city select or the apply button closed it before the
 * control had a chance to act, and the board looked untouched.
 */

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigate,
}));

function phone(width = 390) {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
}

function renderFilter() {
  return render(
    <LangProvider>
      <FilterBar filters={{}} />
    </LangProvider>,
  );
}

async function openSheet() {
  fireEvent.click(screen.getByRole("button", { name: "Filters" }));
  return await screen.findByRole("dialog");
}

describe("the filter panel on a phone", () => {
  beforeEach(() => {
    navigate.mockReset();
    phone();
  });

  it("stays open when the visitor presses the city select", async () => {
    renderFilter();
    const sheet = await openSheet();

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "City" }));

    // The sheet is still on screen and still holds its city select.
    expect(screen.getByRole("dialog")).toBe(sheet);
    expect(screen.getByRole("combobox", { name: "City" })).toBeTruthy();
  });

  it("applies the chosen city instead of closing on the press", async () => {
    renderFilter();
    await openSheet();

    fireEvent.change(screen.getByRole("combobox", { name: "City" }), {
      target: { value: "Gangnam" },
    });

    const apply = screen.getByRole("button", { name: "Show rooms" });
    fireEvent.mouseDown(apply);
    fireEvent.click(apply);

    await waitFor(() => expect(navigate).toHaveBeenCalledTimes(1));
    const call = navigate.mock.calls[0]?.[0] as { to: string; search: () => unknown };
    expect(call.to).toBe("/");
    expect(call.search()).toEqual({ city: "Gangnam" });
  });

  it("keeps the All-Seoul filter when the sheet is applied untouched", async () => {
    renderFilter();
    await openSheet();

    const apply = screen.getByRole("button", { name: "Show rooms" });
    fireEvent.mouseDown(apply);
    fireEvent.click(apply);

    await waitFor(() => expect(navigate).toHaveBeenCalledTimes(1));
    const call = navigate.mock.calls[0]?.[0] as { search: () => unknown };
    // No city means every room in Seoul, which is what "서울 전체" says.
    expect(call.search()).toEqual({});
  });
});
