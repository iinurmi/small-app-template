# Changelog

The key changes, newest first. Format: [Keep a Changelog](https://keepachangelog.com/). Versions: [SemVer](https://semver.org/).

How to write an entry:
- Add it under **Unreleased** in the same change (commit) as the code.
- Write for the people who use the app, not a programmer: what changed and why it matters.
- Mark anything that needs action when deploying with **⚠️ Deploy:**. Examples: a new `.env` setting, a database migration, everyone needing new login links.
- On release, rename **Unreleased** to the new version and date. Then add a fresh empty **Unreleased** section.

Sections to use: **Added**, **Changed**, **Fixed**, **Removed**, **Security**.

## [Unreleased]

### Added
- **Security audits.** A checklist ([docs/security/owasp-checklist.md](docs/security/owasp-checklist.md)) shows how the app meets the OWASP secure coding practices and lists the open gaps. Say "security audit" to Claude to re-check it and get a dated report in `docs/security/audits/`. A new automatic test (`test/guardrails.test.js`) stops common risky code from slipping in, and each release now does a quick security check. See [decision 0007](docs/decisions/0007-owasp-security-audit.md).

### Security
- **Security log.** Admins can now see who logged in, failed logins, blocked login attempts and every admin change under **Admin → Security log**. It never stores login links, passwords or cookies; addresses are shortened to the network, and entries are deleted after 90 days. See [decision 0008](docs/decisions/0008-security-log.md). ⚠️ Deploy: adds a database table, created automatically on start; the update command's backup is the way back.
- **Newer Node.js.** The app now runs on Node.js 22.24.0 instead of 22.14.0, so it gets almost two years of Node security fixes. ⚠️ Deploy: the normal update command rebuilds the image; no other steps.
- **Garbled web addresses no longer cause server errors.** A link or cookie with broken `%` codes, or a request for `//`, now gets a clean "bad request" or "not logged in" answer instead of an internal error and an error message in the server log.

### Changed
- **HTTPS comes from a shared setup of its own.** The Caddy that handles HTTPS is now a small separate repo, [server-caddy](https://github.com/iinurmi/server-caddy), set up once per server, instead of living inside the CS calendar. `docs/HOSTING.md` part A and the reload command are updated. See [decision 0006](docs/decisions/0006-caddy-in-its-own-repo.md).

## [0.1.0] – 2026-12-06

### Added
- First version of the template, taken from the CS Team Calendar v0.7.1: personal login links (viewable again), optional admin password set on the server, admin screen for members and settings, backups, a hardened Docker image, and an example shared list to replace.
- Hosting next to other apps on one domain, behind a shared Caddy (see `docs/HOSTING.md`).
