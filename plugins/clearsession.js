import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import isOwnerOrSudo from '../lib/isOwner.js';
import { channelInfo } from '../lib/messageConfig.js';
export default {
    command: 'clearsession',
    aliases: ['clearses', 'csession'],
    category: 'owner',
    description: 'Optimize the session store and clear legacy session files',
    usage: '.clearsession',
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        try {
            const senderId = message.key.participant || message.key.remoteJid;
            const isOwner = await isOwnerOrSudo(senderId, sock, chatId);
            if (!message.key.fromMe && !isOwner) {
                return await sock.sendMessage(chatId, { text: '*This command can only be used by the owner!*', ...channelInfo });
            }
            const sessionDir = path.join(process.cwd(), 'session');
            const sessionDb = path.join(process.cwd(), 'session.db');
            const hasDb = fs.existsSync(sessionDb);
            const hasLegacyFiles = fs.existsSync(sessionDir);
            if (!hasDb && !hasLegacyFiles) {
                return await sock.sendMessage(chatId, { text: '*Session not found!*', ...channelInfo });
            }
            await sock.sendMessage(chatId, { text: '🔍 Optimizing session for better performance...', ...channelInfo });
            let msgText = '✅ Session optimized successfully!\n\n📊 Statistics:\n';
            if (hasDb) {
                const db = new DatabaseSync(sessionDb);
                try {
                    db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
                    db.exec('PRAGMA optimize');
                }
                finally {
                    db.close();
                }
                msgText += `• SQLite session: checkpointed and optimized (${(fs.statSync(sessionDb).size / 1024).toFixed(0)} KB)\n`;
            }
            if (hasLegacyFiles) {
                let filesCleared = 0;
                let errors = 0;
                const errorDetails = [];
                const files = fs.readdirSync(sessionDir);
                for (const file of files) {
                    if (file === 'creds.json')
                        continue;
                    if (file.startsWith('app-state-sync-key-'))
                        continue;
                    try {
                        fs.unlinkSync(path.join(sessionDir, file));
                        filesCleared++;
                    }
                    catch (err) {
                        errors++;
                        errorDetails.push(`Failed to delete ${file}: ${err.message}`);
                    }
                }
                msgText += `• Legacy files cleared: ${filesCleared}\n`;
                if (errors > 0)
                    msgText += `\n⚠️ Errors encountered: ${errors}\n${errorDetails.join('\n')}`;
            }
            await sock.sendMessage(chatId, { text: msgText, ...channelInfo });
        }
        catch (e) {
            await sock.sendMessage(chatId, { text: `❌ Failed to optimize session: ${e.message}`, ...channelInfo });
        }
    }
};
