# Compatibility matrix

Canonical copy lives in MEGA-MD; keep the copies in the other repos in sync.

| Project | Version | Baileys | Node | Session format | Known notes |
|---|---|---|---|---|---|
| MEGA-MD | 6.0.0 | 7.2.4 | 24 | Gist `creds.json` (BufferJSON) imported into `session.db` (`node:sqlite`) | Interactive buttons may not render in private chats on some clients; plain text fallback used |
| Suhail-Md-3.0 | 3.1.0-dev | 7.2.4 | 24 | Mega file `<key>#<id>`, prefix `GlobalTechInfo/Suhail-Md_`, imported into `session.db` | `discord-mongoose-economy` needs the mongoose option shim in `lib/compat.js` |
| suhail-pair | 2.0.0 | 7.2.4 | 24 | Produces the Mega session for Suhail-Md-3.0 (creds only, BufferJSON) | Keys are regenerated on first login |

Update this table whenever a dependency migration lands (see `MIGRATION.md`).
