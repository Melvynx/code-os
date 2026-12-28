# Code OS

**Start at [`INSTALLATION.md`](INSTALLATION.md)** for the skill map. New VPS: `$code-vps-setup` — `.agents/skills/code-vps-setup/SKILL.md`. That is the only install skill. Do not load `$code-os` to provision.

Code OS turns a Mac or Linux host into one legible development environment. It discovers repositories, every Git worktree and subproject; observes and controls Portly applications and coding agents; groups screenshots by feature; synchronizes a private skills repository; and exposes the result through one secure service.

Project Git inspection is read-only. Portly remains the process supervisor. Code OS is the only supported transport for the dashboard, private files, screenshots, and tunneled development applications.

`$code-os` (`.agents/skills/code-os/SKILL.md`) operates an already-running dashboard only.

## Quick start

A new Linux VPS is `INSTALLATION.md` then `$code-vps-setup`, not this command list. Always pass `--non-interactive` and a real `--dashboard-host`. Omit `--cloudflare-tunnel-id` on a new machine.

```bash
go build -o bin/code-os ./cmd/code-os
./bin/code-os setup --non-interactive \
  --projects-root /root/projects \
  --screenshots-root ~/.local/share/code-os/screenshots \
  --files-root ~/.local/share/code-os/files \
  --dashboard-host code-os.example.com \
  --public-port-host 'port{port}.example.com' \
  --cloudflare-account-id <accountId> \
  --cloudflare-zone-id <zoneId> \
  --cloudflare-token-file ~/.config/tokens/cloudflare-cli.txt \
  --skills-repository git@github.com:YOUR_ACCOUNT/agents-config.git \
  --skills-directory ~/.agents
./bin/code-os service install
./bin/code-os doctor
```

Open `http://127.0.0.1:7890`; the root redirects to the authenticated command center under `/app/`. Documentation remains public under `/docs`. Configuration defaults to `~/.config/code-os/config.json`; runtime data defaults to `~/.local/share/code-os`.

On Linux, `setup` installs a persistent Portly CLI (`/usr/local/bin/portly` or `~/.local/bin/portly`), creates screenshot/files dirs at `0700`, derives `port{port}.<zone>` (never a wildcard), provisions the Cloudflare tunnel when the token is present, registers discovered Git repos as Portly projects without starting servers, and installs the Portly / remote-webview / verify skills. `service install` copies the binary out of any `.cleanup-*` path, enables linger, starts Code OS, and installs the skills-sync and port-sync timers. Running the command again updates the units and restarts the daemon on the current binary.

Do not hardcode product names. After clone, `add-server` from each repo's real command, port, and health check. Copy env files from a private store (`0600`); never commit or print values. Heavy typechecks: `NODE_OPTIONS=--max-old-space-size=6144`. If `pnpm install` ignores build scripts, run `pnpm approve-builds` before treating the install as complete.

## Commands

```text
code-os setup       Write the per-machine configuration
code-os dashboard   Run the loopback command center and gateway
code-os scan        Print the current environment snapshot as JSON
code-os status      Show a compact environment summary
code-os doctor      Check configuration, secrets, Git, Portly, and tunnel inputs
code-os cloudflare  Print the managed tunnel ingress configuration
code-os service     Install the dashboard and skills-sync user services
code-os cleanup     Preview idle Portly development apps, or stop them with --apply
code-os skills-sync Synchronize the configured private skills repository
code-os version     Print the build version
```

## Build and test

```bash
pnpm --dir website install --frozen-lockfile
pnpm --dir website typecheck
pnpm --dir website build
pnpm --dir internal/dashboard install --frozen-lockfile
pnpm --dir internal/dashboard typecheck
pnpm --dir internal/dashboard test
pnpm --dir internal/dashboard build
go test ./...
go vet ./...
go build -o bin/code-os ./cmd/code-os
```

The React/Vite/TanStack Router dashboard uses shadcn/ui primitives and is embedded under `/app/`. The public TanStack Start documentation and product assets ship in the same Go binary. The server routes `/` to the command center and keeps `/docs` public.

## Security model

- The daemon binds to `127.0.0.1`; Cloudflare Tunnel is the TLS transport.
- Documentation is public. `/` redirects to `/app/`; `/app`, `/api`, `/media`, `/files`, and every `portNNNN` gateway require Code OS origin authentication.
- Login uses a password-manager-compatible form, rate limiting, a stable 256-bit signing key, and `HttpOnly` secure cookies.
- After a valid password sign-in, the user can trust the detected exact public IP. Trusted IPs are stored locally in a mode-`0600` file, apply to the dashboard and protected ports, and can be revoked from Settings.
- There is no anonymous artifact host. Screenshots and verification files stay private and non-cacheable.
- A separate bypass key authorizes only `GET` and `HEAD` image reads under `/media/` and `/files/`. It never grants dashboard, settings, API, or application-gateway access.
- Cloudflare token values are write-only, stored in a `0600` file, and never returned by the settings API.
- Settings only accept absolute non-root paths and credential-free GitHub repository URLs.
- The gateway proxies only running, healthy ports reported by Portly. Local agents continue to use loopback directly.
- Process controls require an authenticated same-origin `POST`. Application IDs must match a currently running Portly server; agent IDs include both PID and kernel start time to prevent PID-reuse mistakes. Code OS refuses to terminate the process tree that hosts itself.

The Applications page graphs current CPU and resident memory for running Portly apps and detected Codex, Cursor, Claude, OpenCode, Aider, and Gemini agents. Agent child processes are grouped under their owning agent. “Kill” uses Portly for applications and `SIGTERM` for agents; both actions require confirmation.

The complete Portly inventory stays visible below the live resource view, including stopped and failed applications. This keeps process supervision in Portly while making both current load and historical app state visible in one place.

Private image examples:

```text
https://<dashboard-host>/media/<screenshot-id>?bp=<url-encoded-key>
https://<dashboard-host>/files/<feature>/<evidence>.png?bp=<url-encoded-key>
```

Treat the complete URL as a bearer secret. Keep it out of source control, issue trackers, analytics, shell tracing, and broad logs; rotate the bypass key if it leaks.

## Daily app cleanup

On Linux, add an optional `appCleanup` section to the machine configuration. This example checks selected development apps daily at 20:00 UTC.

```json
{
  "appCleanup": {
    "atUTC": "20:00",
    "idleFor": "4h",
    "include": ["*/web", "*/preview-*", "example/dev"],
    "exclude": ["always-on/*"],
    "extraPorts": {"example/dev": [9222]}
  }
}
```

Patterns match Portly `project/server` names. Exclusions take priority. Temporary jobs and unlisted servers stay running. Code OS records only the last access time for each port at the start and end of authenticated gateway requests. A server must be older than the idle window and have no recent gateway activity. An established TCP connection on its main port or any listed extra port also prevents a stop. Completed requests that bypass the gateway leave no access record.

Open **Applications → Daily cleanup** in the dashboard to see the systemd timer status and next run in your local time. Expand **Preview** to see what would happen now, including the reason each app is kept. The preview is read-only and the scheduled job checks again when it runs.

Run `code-os cleanup` to preview the selection from the CLI. Use `code-os service install --units-only` to restart the gateway and install the persistent systemd user timer without reinstalling agent skills. Repeat after changing the schedule or removing the section to disable cleanup. The timer runs `code-os cleanup --apply`, which rechecks each server's identity, activity and connections with Portly and `ss` before requesting a stop. Inspect the next run and past decisions with

```bash
systemctl --user list-timers code-os-cleanup.timer
journalctl --user -u code-os-cleanup.service
```

## Skills synchronization

Set the GitHub repository, local checkout, and branch in `/app/settings`. Run `code-os skills-sync`, or install the two-minute timer with `code-os service install`. Only the skills repository is mutated; project repositories remain read-only. Keep credentials, tokens, machine config, and screenshots outside the skills repository.

## Architecture

```text
Git/worktrees ─┐
Portly JSON ───┼──▶ Code OS (127.0.0.1:7890) ──▶ public docs
Screenshots ───┤                  ├──────────────▶ authenticated app/API/files
Private files ─┘                  └──────────────▶ authenticated port gateway
```
