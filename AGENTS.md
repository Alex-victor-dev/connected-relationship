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

## Application architecture
- Keep public authentication/invitation routes at top level and private views under the managed `_authenticated` gate, so session checks remain consistent.
- Use the generated typed browser database client with RLS; transactional relationship and invitation changes use restricted PostgreSQL RPCs, so membership cannot be written directly.
- Share relationship queries and pure score calculations through focused services and reusable views, so every page reads real persisted data.
- Preserve evaluation rows as append-only history and generate regression events in database triggers, so UI updates cannot erase honest feedback.
