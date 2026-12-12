import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AnmeldungBadge } from "@/components/listing-card";
import { LangProvider } from "@/hooks/use-lang";
import { translate } from "@/lib/i18n";

/**
 * The Anmeldung pill on a result card. A reader scanning rooms meets the two
 * good answers — 가능 in green, 협의 in warm amber — and never a red 불가 tag:
 * the board does not open with what a room lacks. The detail page still states
 * the actual value in its spec grid.
 */

describe("the Anmeldung pill on a room card", () => {
  it("draws nothing for a room that cannot be registered", () => {
    const { container } = render(
      <LangProvider>
        <AnmeldungBadge value="no" short />
      </LangProvider>,
    );
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByText(translate("en", "card.anmShortNo"))).toBeNull();
  });

  it("draws possible in green", () => {
    render(
      <LangProvider>
        <AnmeldungBadge value="yes" short />
      </LangProvider>,
    );
    const pill = screen.getByText(translate("en", "card.anmShortYes"));
    expect(pill.className).toContain("text-success");
    expect(pill.className).toContain("bg-success-soft");
  });

  it("draws negotiable in its own warm pill", () => {
    render(
      <LangProvider>
        <AnmeldungBadge value="negotiable" short />
      </LangProvider>,
    );
    const pill = screen.getByText(translate("en", "card.anmShortNeg"));
    expect(pill.className).toContain("text-warning-foreground");
    expect(pill.className).toContain("bg-warning-soft");
  });
});
