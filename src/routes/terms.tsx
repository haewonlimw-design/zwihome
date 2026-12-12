import { createFileRoute } from "@tanstack/react-router";

import { LegalDocPage } from "@/components/legal-page";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "이용 약관 — Zwihome 쯔비홈" },
      {
        name: "description",
        content:
          "Zwihome 게시판의 성격, 안전 수칙, 게시물 규칙과 수수료를 안내합니다.",
      },
      { property: "og:title", content: "이용 약관 — Zwihome 쯔비홈" },
    ],
  }),
  component: () => <LegalDocPage page="terms" />,
});
