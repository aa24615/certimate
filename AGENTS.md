# AGENTS.md

## Cursor Cloud specific instructions

Certimate is a single self-hosted app (no external services): a Go/[PocketBase](https://github.com/pocketbase/pocketbase)
monolith with an embedded SQLite database (`pb_data/`), plus a React + Vite + TypeScript SPA in `ui/`
that is built into `ui/dist` and embedded into the Go binary. Scheduler and workflow engine run as
in-process goroutines — there is no separate DB/worker/queue to start. Standard dev/build commands
live in `CONTRIBUTING.md` and `ui/package.json`; only the non-obvious caveats are below.

### Running the two dev services

- Backend (from repo root): `go run main.go serve --http 127.0.0.1:8090` (API + serves embedded UI).
- Frontend (from `ui/`): `npm run dev` → Vite on `:5173`, proxies `/api` → `127.0.0.1:8090`, so the
  backend must be running for the UI to work.
- Default admin, auto-seeded by migration on first boot into a fresh `pb_data/`:
  `admin@certimate.fun` / `1234567890` (override via `CERTIMATE_ADMIN_USERNAME` / `CERTIMATE_ADMIN_PASSWORD`).

### Node / npm (important)

- The system `node` on `PATH` (`/exec-daemon/node`) is v22.x and cannot be reordered, but that version
  satisfies the enforced `devEngines` runtime (`>=22.12`). The blocking requirement is npm `>=11.10`,
  which only comes from the nvm-managed Node 24 (`nvm alias default` is set to 24). Interactive shells
  get the right `npm` via `~/.bashrc` sourcing nvm; scripts should `. "$HOME/.nvm/nvm.sh"` first.

### Git submodule

- `pkg/sdk3rd-forked` is required to compile the backend (`go.mod` has `replace` directives pointing
  into it). `.gitmodules` uses an SSH URL that fails in this environment; init it over HTTPS instead:
  `git -c url."https://github.com/".insteadOf="git@github.com:" submodule update --init --recursive`
  (the update script does this).

### Lint EOL gotcha

- The repo enforces CRLF (`.gitattributes` `eol=crlf`, prettier `endOfLine: "crlf"`), but the infra
  checks files out as LF. As a result `npm run lint` (in `ui/`) reports tens of thousands of spurious
  `prettier/prettier  Insert ␍` errors. Re-materialize the working tree with the correct line endings
  before linting: `git ls-files -z -- ui | xargs -0 rm -f && git checkout -- ui`. After that, lint has
  only ~3 pre-existing real code errors + warnings (not environment-related).

### Known pre-existing issues (application code, NOT environment)

- Frontend router crash: `ui/src/routers/index.tsx` declares nested child routes with absolute paths
  (e.g. child `/register` under parent `/login`, and `/workflows/:id/design` under `/workflows/:id`).
  React Router v7.18 rejects these and the SPA fails to render with
  `Uncaught Error: Absolute route path "..." is not valid`. The frontend will not load until those
  nested child paths are made relative. This is an app bug on this branch, unrelated to setup.
- `go test ./internal/domain/expr/...` has a pre-existing failing test (JSON unmarshal mismatch), and
  most `pkg/core/**` provider tests require real cloud credentials / network.
