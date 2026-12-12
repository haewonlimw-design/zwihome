import { createFileRoute } from "@tanstack/react-router";

import { BetaPage } from "@/components/beta-page";

export const Route = createFileRoute("/messages/$id")({
  head: () => ({ meta: [{ title: "Zwihome 쯔비홈 — 준비 중" }] }),
  component: BetaPage,
});
