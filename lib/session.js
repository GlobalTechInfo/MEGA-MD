import path from 'path';
import axios from 'axios';
import { useSqliteAuthState, BufferJSON } from '@whiskeysockets/baileys';
const GITHUB_USERNAME = 'stormfiber';
/**
 * Restore credentials from a GitHub Gist into the SQLite auth state.
 * @param {string} txt - Gist ID with optional prefix
 */
async function SaveCreds(txt) {
    const gistId = txt.replace('GlobalTechInfo/MEGA-MD_', '');
    const gistUrl = `https://gist.githubusercontent.com/${GITHUB_USERNAME}/${gistId}/raw/creds.json`;
    try {
        const response = await axios.get(gistUrl);
        const raw = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
        const creds = JSON.parse(raw, BufferJSON.reviver);
        const dbPath = path.join(process.cwd(), 'session.db');
        const { state, saveCreds, close } = await useSqliteAuthState({ dbPath, driver: 'node:sqlite' });
        try {
            Object.assign(state.creds, creds);
            await saveCreds();
        }
        finally {
            close();
        }
    }
    catch (error) {
        console.error('❌ Error downloading or saving credentials:', error.message);
        if (error.response) {
            console.error('❌ Status:', error.response.status);
            console.error('❌ Response:', error.response.data);
        }
        throw error;
    }
}
export default SaveCreds;
