# Release runbook

Canonical copy lives in MEGA-MD; keep the copies in the other repos in sync.

## Before tagging

1. All repos: clean working tree, `git pull` on `main`.
2. Run `npm run verify` (or `npm run check` where there is no verify) in every repo.
3. Update `COMPATIBILITY.md` if versions changed.

## Tag order (dependencies first)

1. `suhail-pair` - the session producer (Bitbucket)
2. `Suhail-Md-3.0` - the session consumer
3. `MEGA-MD`

## Tagging

```bash
# in each repo, after the final commit
npm version patch --no-git-tag-version   # or set the version by hand
git add -A && git commit -m "chore(release): vX.Y.Z"
git tag vX.Y.Z
git push origin main --tags
```

## Verify each deployment

- Pair: open the web app, generate a session, import it into Suhail.
- Suhail: boot, confirm "Whatsapp Login Successful", send a ping.
- MEGA: boot, confirm the connection is open, send a ping.

## Roll back

- Revert the release commit (`git revert <sha>`) or redeploy the previous tag/image.
- Restore the previous session backup if the auth format changed.
