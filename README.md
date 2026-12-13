# Zwihome (쯔비홈)

서울 단기 전대 정보 게시판 — Seoul sublets, in your language.

- 서울 주요 구·대학가 18개 권역, 15개 언어 번역, 관리비 포함 월 총액(₩), 전입신고·외국인등록 가능 여부 표시.
- 세입자 수수료 0원. 계약·결제에 관여하지 않는 정보 게시판입니다.
- 독일판 Zwi(`getzwi.de`)와 코드·데이터·배포가 완전히 분리되어 있습니다.

## 구조

- `src/data/kr-listings.ts` — 오픈 시점의 서울 샘플 매물 6건(실제 DB 연결 시 이 파일만 교체).
- `src/lib/cities.ts` / `src/lib/districts.ts` — 서울 권역·동네 목록과 좌표.
- `src/lib/about.ts` / `src/lib/legal.ts` — 소개·운영 안내·개인정보·약관.
- `src/lib/i18n.ts`, `src/lib/i18n.*.ts` — 15개 언어 UI 문자열.

## 개발

```bash
npm install
npm run dev
npm test
npm run build
```

배포: Netlify (Nitro `netlify` preset), `bun run build`.
