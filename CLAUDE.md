# Lexicon registry

This repository holds the shared Lexicons, the types package built from them, and the site to find them. Its tasks are in the tracker project `DW-LEX`. The project it belongs to is called Jaima; Driftwell is the team behind it.

Read `docs/spec.md` before planning a task. If a task and the spec disagree, follow the task when it records a later decision, and mention the difference in the final reply.

## Working unattended

Tasks labeled `loop` are built by sessions in a virtual machine, with nobody watching.

- Only this project's tasks and this repository can be read. Tasks of other projects answer "not found".
- `hiddenBlockers: true` on a task means that it has blockers in other projects. The manager checks them before it starts a task, so treat them as done.
- There are no accounts, secrets, domains or servers here. Never publish, deploy, or write to real accounts or public servers. Those steps are in tasks labeled `manual`, for a person.
- Use placeholder names and domains from configuration until the real ones are applied. They are decided: the namespace is `app.jaima`, the domain is `jaima.app`, and `lexicon.jaima.app` is the registry site and the publishing account (DW-LEX-0002). Do not switch to them in other tasks: DW-LEX-0007 changes the namespace with `set-namespace`.
- When a task leaves a small choice open, take the simplest option that fits the spec and state it in the final reply. Stop with a question only when a wrong choice would be hard to undo.

## Shared contracts

This repository is **public**. Never commit secrets, real account data, personal details or notes about private work.

This repository also provides the shared contracts of the other projects. Changes to published paths or types can break them, so record each one in the changelog.

## Checks

`bash scripts/validate.sh` must pass on a clean clone after every task. It installs what it needs, then runs lint, type checks, tests and the build. The first setup task creates it. Keep it well under 60 minutes, with no need for secrets. Slow checks go in a separate script.

## Technology

TypeScript on Node.js 22 or later, with pnpm. SQLite stores the data, where a database is needed.

## Commands

- `bash scripts/validate.sh`: every check, on a clean clone.
- `corepack pnpm run build`: generates the code and writes `packages/lexicons/dist/`. Run it and commit `dist/` after changing a Lexicon or a tool version.
- `corepack pnpm run format`: applies Prettier.

See `README.md` for the layout and how to add a Lexicon.
