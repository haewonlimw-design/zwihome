import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { MessageDialog } from "@/components/message-dialog";
import { VerificationBadge } from "@/components/verification-badge";
import { LangProvider } from "@/hooks/use-lang";

/**
 * Two things a signed-out visitor meets on the room page: the message button
 * that now walks them to sign-up instead of printing a notice, and the badge a
 * verified poster carries.
 */

const navigate = vi.fn();

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => navigate,
}));

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: null, ready: true }),
}));

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/lib/chat-email.functions", () => ({ notifyChatMessage: vi.fn() }));

function renderWithLang(node: React.ReactNode) {
  return render(<LangProvider>{node}</LangProvider>);
}

describe("messaging while signed out", () => {
  it("goes straight to the auth screen with the room as the way back", async () => {
    navigate.mockReset();
    // The visitor is on the room, having arrived with a filter in the address.
    window.history.pushState({}, "", "/listings/room-1?city=Berlin");
    renderWithLang(<MessageDialog listingId="room-1" ownerId="owner-1" title="Sunny room" />);

    const button = screen.getByRole("button", { name: /Message the poster/i });
    fireEvent.click(button);

    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith({
      to: "/auth",
      search: { redirect: "/listings/room-1?city=Berlin" },
    });
    // No dialog and no login notice: the button is the whole answer.
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("the verification badge", () => {
  it("shows 🎓 for students and 💼 for work", () => {
    const { rerender } = renderWithLang(<VerificationBadge type="student" org="hfm-berlin.de" />);
    expect(screen.getByText("Student")).toBeInTheDocument();
    expect(screen.getByText("🎓")).toBeInTheDocument();
    expect(screen.getByLabelText("Student · hfm-berlin.de")).toBeInTheDocument();

    rerender(
      <LangProvider>
        <VerificationBadge type="work" org="deutschebahn.com" />
      </LangProvider>,
    );
    expect(screen.getByText("Work")).toBeInTheDocument();
    expect(screen.getByText("💼")).toBeInTheDocument();
  });

  it("renders nothing without a badge", () => {
    const { container } = renderWithLang(<VerificationBadge type="none" org={null} />);
    expect(container.textContent).toBe("");
  });

  it("speaks Korean and Chinese", () => {
    window.localStorage.setItem("zwi.lang", "ko");
    const { unmount } = renderWithLang(<VerificationBadge type="student" org="snu.ac.kr" />);
    expect(screen.getByText("학생 인증")).toBeInTheDocument();
    unmount();

    window.localStorage.setItem("zwi.lang", "zh");
    renderWithLang(<VerificationBadge type="work" org="acme.de" />);
    expect(screen.getByText("职场认证")).toBeInTheDocument();
    window.localStorage.removeItem("zwi.lang");
  });
});
