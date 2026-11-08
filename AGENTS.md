<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Finance data loads once via `financeQuery` (src/lib/data.ts) in the `_authenticated` layout loader; pages read it with `useFinance()` and call `useRefresh()` after writes — one cache, no per-page fetching.
- Sample data is seeded per user by the `seed_demo_for` DB function (called from the auth.users signup trigger); never seed from the client. All data stays user-editable.
- Bank/UPI/card sync providers live in src/lib/integrations.ts and stay marked "Needs credentials" until a verified server route under /api/public/sync/ writes `source='sync'` rows; never simulate syncing.
- Keep transaction filtering and CSV serialization in browser-safe finance helpers so reports and transaction downloads share tested behavior.
