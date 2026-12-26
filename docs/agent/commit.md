# Commit workflow

## Workflow

- Commit only when the user explicitly asks. Push only when the user explicitly asks to push.
- When splitting a large working tree into multiple commits, present the proposed headers and bullet lists first. Wait for user confirmation before running `git add` or `git commit`.
- Stage only intended changes and review them with `git diff --cached` before committing. Keep unrelated edits, secrets, and `.env` files out of commits.
- Agents create commits non-interactively and leave the `czg` prompt to human contributors.
- Run relevant checks before committing. Let Lefthook run normally and never use `--no-verify`. `pre-commit` runs tailwind-lint and Biome on supported staged files and re-stages fixes. `commit-msg` validates the message with Commitlint. `pre-push` runs `bun run test`.

## Message format

Write the header and body in English.

```text
:recycle: refactor(home): colocate bear demo

- Keep the bear counter and its store inside the home slice
- Run the existing counter tests alongside the relocated store
```

- **Header** uses `:emoji: type(scope): subject`. Use an imperative, lower-case subject without a trailing period. Keep the entire header at most 50 characters and state a concrete outcome.
- **Scope** names the primary module, such as `home`, `theme`, or `i18n`. Omit it when the change has no single owner. Add `!` before the colon for breaking changes.
- **Emoji** goes at the start of the header and follows the fixed mapping `feat` → `:sparkles:`, `fix` → `:bug:`, `docs` → `:memo:`, `style` → `:lipstick:`, `refactor` → `:recycle:`, `perf` → `:zap:`, `test` → `:white_check_mark:`, `build` → `:package:`, `ci` → `:ferris_wheel:`, `chore` → `:hammer:`, and `revert` → `:rewind:`.
- **Body** is required. Leave a blank line after the header, then write one sentence per hyphenated bullet, with up to 100 characters per line. Describe specific behavior, edge cases, and tests. Keep file paths and prose paragraphs out of the body.

## Scoping and grouping

A commit is one module. A module is a toolchain foundation, a shared package, or one user-facing capability. Read the history as a sequence of those modules, not as a diary of the editing session.

Order commits by dependency. The usual order is the workspace, the interface kit, internationalization, the app shell, the database, the API, auth, then each product surface. A later commit may import an earlier module. It must not rely on a module that has not been committed yet.

Keep the commit count moderate and the commits similar in weight. For this repository, about 30 commits is the right shape for the whole `dev` history. A cohesive module of a few hundred to about two thousand lines is the normal size. A generated lockfile or a migration snapshot does not make a commit bloated. Do not put an entire product area in one commit and leave unrelated 30-line commits beside it. Do not pad a small module with unrelated files to make the counts match.

When rebuilding history, keep the author date and committer date of each module at the time that work originally landed. Dates increase from the first toolchain commit through the latest docs commit. Do not stamp every rewritten commit with the moment the rewrite ran.

Split a large surface on a real seam. Land the data model, then the screen that reads it. Land mail delivery, then the forms that send it. Land leaf components, then the screen that composes them. Do not split one component file across commits.

Keep a file with the module that owns it. Update a shared file again only when a later module has to extend it. The translation catalog ships with internationalization. The lockfile ships with the workspace. A route barrel grows when a later screen adds an export. That later commit replaces the barrel with the version that includes the new export.

These are the `dev` modules, in history order:

| Commit scope | What belongs there |
| ------------ | ------------------ |
| `workspace`  | Toolchain, lockfile, environment schema, and license |
| `ui`         | Form and overlay controls, then sidebar and display surfaces |
| `i18n`       | Routing, navigation, and both message catalogs |
| `app`        | Providers, global styles, theme, language, and the home demo |
| `db`         | Postgres, Drizzle, and the schema migrations |
| `api`        | tRPC server and client. Feature procedures register on the app router |
| `auth`       | Sessions, mail, roles, then the account screens |
| `command`    | Command menu, including sign-in and sign-out |
| `dashboard`  | Admin shell, navigation, and user management |
| `photos`     | File reading, library chrome, then the workspace that composes them |
| `lightbox`   | The `@camlife/lightbox` package |
| `gallery`    | Public photo pages and their chrome |
| `camera`     | Playground camera model, then the viewer |
| `docs`       | README, agent docs, and the frosted-glass skill |

## Rewriting history

Rewrite commits only when the user asks. Keep a backup branch, then rebuild `dev` so the tip tree matches that backup plus the documentation change in the same task.

Do not force-push. If `origin/dev` still has the old history, say that updating the remote needs a force push and wait for the user to ask. Delete a tag the user names, including its remote tag.
