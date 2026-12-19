# Dependency migration checklist (Baileys / Node)

Canonical copy lives in MEGA-MD; keep the copies in Suhail-Md-3.0 and suhail-pair identical.

## 0. Pre-flight

- [ ] Read the Baileys release notes and the migration guide for the target version
- [ ] Record baseline: `node -v`, `npm ls @whiskeysockets/baileys`, `npm audit`
- [ ] Use the same branch name in each repo: `migration/baileys-X.Y.Z`

## 1. Version bumps

- [ ] `package.json` dependencies: `@whiskeysockets/baileys` (all repos)
- [ ] `package-lock.json`: `npm install`
- [ ] README Baileys badge and Node version mentions
- [ ] `.replit` modules + `replit.nix`
- [ ] Dockerfile(s) base image / Node version
- [ ] Shell installers (`lib/install.sh`, deploy scripts)

## 2. Breaking-change sweep

- [ ] Removed/renamed exports: `grep -rnE "fromObject\(|toObject\(|isJidUser|makeInMemoryStore|printQRInTerminal|useMultiFileAuthState" --include="*.js" .` (also `.smd` files!)
- [ ] Proto helpers replaced with `.create()` / `.encode()` / `.decode()`
- [ ] `getMessage` returns `undefined` when missing and only matches the same `fromMe`
- [ ] Reconnect logic maps the new stream error codes (`connectionReplaced` 440, `loggedOut` 401, ...)
- [ ] Pairing code flow catches `requestPairingCode` rejections
- [ ] Auth store supports every `SignalDataTypeMap` key (`lid-mapping`, `device-list`, `tctoken`, `message-secret`)
- [ ] Interactive messages: raw `buttonsMessage` is rejected; use `replyButtons` / `interactive`

## 3. Verify

- [ ] `npm ci` from a clean checkout
- [ ] `npm run verify` (lint + tests + audit) in every repo that has it
- [ ] `node .github/scripts/syntax-check.js` and `check-deps.js` (Suhail)
- [ ] Boot the app once and pair a test number
- [ ] Session produced by suhail-pair imports into Suhail-Md-3.0 (`lib/creds.js`)

## 4. Docs and release

- [ ] README requirements table, replit/Docker instructions
- [ ] Update `COMPATIBILITY.md` matrix
- [ ] Commit per repo with the same conventional message, push, tag

## 5. Post-flight

- [ ] Watch the first production connection for stream errors or decrypt failures
- [ ] Keep the previous session backup until the new one is confirmed
