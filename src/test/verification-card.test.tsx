import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { VerificationCard } from "@/components/verification-card";
import { LangProvider } from "@/hooks/use-lang";

/**
 * The badge card on the account page: the address form for a member without a
 * badge, the verified line for one with it, and the chat-mail switch either way.
 */

const state: {
  type: "none" | "student" | "work";
  org: string | null;
  chatEmailNotifications: boolean;
  codeMailReady: boolean;
} = {
  type: "none",
  org: null,
  chatEmailNotifications: true,
  codeMailReady: true,
};

vi.mock("@/lib/verification.functions", () => ({
  fetchVerificationState: async () => ({
    type: state.type,
    org: state.org,
    verifiedAt: state.type === "none" ? null : "2026-12-10T00:00:00Z",
    chatEmailNotifications: state.chatEmailNotifications,
    codeMailReady: state.codeMailReady,
  }),
  requestVerificationCode: vi.fn(),
  confirmVerificationCode: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({ update: () => ({ eq: async () => ({ error: null }) }) }),
  },
}));

function renderCard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <LangProvider>
        <VerificationCard userId="user-1" />
      </LangProvider>
    </QueryClientProvider>,
  );
}

describe("the account badge card", () => {
  it("offers the address form and the code step to a member without a badge", async () => {
    state.type = "none";
    state.org = null;
    renderCard();

    expect(await screen.findByText("Verification badge")).toBeInTheDocument();
    expect(await screen.findByText("University or work email")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send code" })).toBeInTheDocument();
    expect(screen.getByText("Chat email notifications")).toBeInTheDocument();
    expect(screen.getByRole("switch")).toBeChecked();
  });

  it("shows the badge and its organisation once verified", async () => {
    state.type = "student";
    state.org = "hfm-berlin.de";
    renderCard();

    await waitFor(() => expect(screen.getByText("Student")).toBeInTheDocument());
    expect(screen.getAllByText(/hfm-berlin\.de/).length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Send code" })).toBeNull();
  });

  it("says so when code mail is not switched on", async () => {
    state.type = "none";
    state.org = null;
    state.codeMailReady = false;
    renderCard();

    expect(await screen.findByText(/Email sending is not switched on yet/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send code" })).toBeDisabled();
  });

  it("leaves the chat-mail switch off when the member turned it off", async () => {
    state.type = "none";
    state.codeMailReady = true;
    state.chatEmailNotifications = false;
    renderCard();

    await waitFor(() => expect(screen.getByText("Chat emails are off")).toBeInTheDocument());
    expect(screen.getByRole("switch")).not.toBeChecked();
  });
});
