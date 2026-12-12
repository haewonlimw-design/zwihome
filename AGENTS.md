# Zwihome — notes for whoever works here next

Zwihome (쯔비홈) is the Seoul board. It was forked from the German Zwi app but is
a separate product: separate repository, separate Netlify site, and its own room
list in `src/data/kr-listings.ts`. Nothing here reads or writes the German
database, and no change here should be pushed back to that project.

- Rooms come from `src/data/kr-listings.ts`; `src/lib/listings.server.ts` is the
  only reader, so connecting a Seoul database later is one file.
- Areas and neighbourhoods: `src/lib/cities.ts`, `src/lib/districts.ts`.
- Money is won: `formatEuro()` in `src/lib/i18n.ts` renders `₩650,000`.
- 전입신고 / 외국인등록 replaces the German Anmeldung in every language.
- Accounts, chat, posting and admin are not connected yet; their routes show
  `BetaPage`.
