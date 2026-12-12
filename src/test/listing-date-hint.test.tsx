import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ListingFields } from "@/components/listing-fields";
import { LangProvider } from "@/hooks/use-lang";
import { emptyListingFields } from "@/lib/listing-form";

/**
 * The date fields say what is wrong under the field itself, so the host does not
 * have to press save — and read the browser's own bubble in its own locale — to
 * learn that the year was typed wrong.
 */

function renderFields(patch: { move_in?: string; move_out?: string }) {
  const values = {
    ...emptyListingFields("en"),
    title: "Sunny room in Neukölln",
    move_in: "2027-02-01",
    move_out: "2027-03-31",
    ...patch,
  };
  return render(
    <LangProvider>
      <ListingFields values={values} onChange={() => {}} />
    </LangProvider>,
  );
}

describe("the date fields", () => {
  it("say nothing while both dates can be read", () => {
    renderFields({});
    expect(screen.queryByText(/2025 and 2035/)).toBeNull();
  });

  it("name a year typed longer than four digits", () => {
    renderFields({ move_in: "202702-01-01" });
    expect(screen.getByText(/2025 and 2035/)).toBeTruthy();
  });

  it("name a day that does not exist", () => {
    renderFields({ move_out: "2027-02-30" });
    expect(screen.getByText(/does not exist/)).toBeTruthy();
  });
});
