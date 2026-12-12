import { createFileRoute } from "@tanstack/react-router";

import { LegalDocPage } from "@/components/legal-page";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "개인정보 처리방침 — Zwihome 쯔비홈" },
      {
        name: "description",
        content:
          "Zwihome가 다루는 최소한의 정보와 보관·삭제 방법을 설명합니다.",
      },
      { property: "og:title", content: "개인정보 처리방침 — Zwihome 쯔비홈" },
    ],
  }),
  component: () => <LegalDocPage page="privacy" />,
});
