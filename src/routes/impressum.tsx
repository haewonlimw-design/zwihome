import { createFileRoute } from "@tanstack/react-router";

import { LegalDocPage } from "@/components/legal-page";

export const Route = createFileRoute("/impressum")({
  head: () => ({
    meta: [
      { title: "운영 안내 — Zwihome 쯔비홈" },
      {
        name: "description",
        content:
          "Zwihome 운영자와 게시판 성격, 하는 일과 하지 않는 일을 안내합니다.",
      },
      { property: "og:title", content: "운영 안내 — Zwihome 쯔비홈" },
    ],
  }),
  component: () => <LegalDocPage page="impressum" />,
});
