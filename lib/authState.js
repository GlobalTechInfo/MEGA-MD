import fs from 'fs';
import { useSqliteAuthState } from '@whiskeysockets/baileys';

/** Open the SQLite auth state used by the bot and its clones. */
export async function openAuthState({ dbPath = './session.db' } = {}) {
    return useSqliteAuthState({ dbPath, driver: 'node:sqlite' });
}

/** Remove a SQLite auth state and its legacy folder. */
export function clearAuthState(folder = './session', dbPath = './session.db') {
    for (const p of [folder, dbPath, `${dbPath}-wal`, `${dbPath}-shm`]) {
        try {
            fs.rmSync(p, { recursive: true, force: true });
        }
        catch (_e) { /* ignore */ }
    }
}
