# Commit workflow

## Workflow

- Commit or push only when the user asks.
- For a requested multi-commit change, group files by cohesive capability and dependency order.
- Stage only the intended files and review `git diff --cached` before committing.
- Keep unrelated changes, secrets, and `.env` files out of commits.
- Let Lefthook run normally. Do not skip hooks with `--no-verify`.
- Create commits non-interactively; leave the `czg` prompt for human contributors.

## Message format

Write the header and body in English. Include a body with one sentence per hyphenated bullet.

```text
:recycle: refactor(home): colocate bear demo

- Keep the bear counter and its store inside the home slice
- Run the existing counter tests alongside the relocated store
```

- Use `:emoji: type(scope): subject`; keep the header at most 50 characters.
- Use an imperative, lower-case subject without a trailing period.
- Name the primary module in `scope`; omit it when there is no single owner.
- Use `!` before the colon for breaking changes.
- Use these emoji mappings: `feat` `:sparkles:`, `fix` `:bug:`, `docs` `:memo:`,
  `style` `:lipstick:`, `refactor` `:recycle:`, `perf` `:zap:`, `test` `:white_check_mark:`,
  `build` `:package:`, `ci` `:ferris_wheel:`, `chore` `:hammer:`, `revert` `:rewind:`.
- Keep each body line at or below 100 characters. Describe behavior and relevant checks.

## Grouping

A commit should represent one coherent module or user-facing capability. Split work when there is a real dependency seam, such as a data model that must land before its screen. Keep a component and all of its changes together. Do not pad a small commit with unrelated files or combine unrelated product areas into one commit.

## Hooks

- `pre-commit` formats staged files and runs the Tailwind class check.
- `commit-msg` validates the commit message.
- `pre-push` runs `bun run test`.

Use `--force-with-lease` only when the user explicitly requests rewriting a pushed commit and the remote ref still matches the expected value. Never overwrite an unexpected remote update.
