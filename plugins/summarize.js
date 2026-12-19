import { downloadMediaMessage } from '@whiskeysockets/baileys';
import { runPy } from '../lib/native.js';
import path from 'path';
import fs from 'fs';
export default {
    command: 'summarize',
    aliases: ['tldr', 'shorten'],
    category: 'tools',
    description: 'Summarize a long text',
    usage: '.summarize <text or reply to a text/file>',
    ownerOnly: false,
    groupOnly: false,
    adminOnly: false,
    isPrefixless: false,
    cooldown: 5,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const channelInfo = context.channelInfo || {};
        const quoted = message.message?.extendedTextMessage?.contextInfo?.quotedMessage || null;
        const quotedText = quoted?.conversation || quoted?.extendedTextMessage?.text || '';
        const text = args.join(' ') || quotedText;
        if (!text && !quoted?.documentMessage) {
            return await sock.sendMessage(chatId, {
                text: '📝 *SUMMARIZE*\n\nUsage:\n• `.summarize <long text>`\n• Reply to a text or document with `.summarize`',
                ...channelInfo
            }, { quoted: message });
        }
        const tempDir = path.join(process.cwd(), 'temp');
        fs.mkdirSync(tempDir, { recursive: true });
        const tmpFile = path.join(tempDir, `sum_${Date.now()}.txt`);
        try {
            if (quoted?.documentMessage) {
                const buf = await downloadMediaMessage({ message: { documentMessage: quoted.documentMessage } }, 'buffer', {});
                fs.writeFileSync(tmpFile, buf);
            }
            else {
                fs.writeFileSync(tmpFile, text);
            }
            const { stdout } = await runPy('textsum.py', ['summary', '--file', tmpFile], { timeout: 30000 });
            const data = JSON.parse(stdout.trim());
            if (data.error) {
                return await sock.sendMessage(chatId, { text: `❌ ${data.error}`, ...channelInfo }, { quoted: message });
            }
            await sock.sendMessage(chatId, {
                text: `📝 *SUMMARY* (${data.picked}/${data.sentences} sentences)\n\n${data.summary}`,
                ...channelInfo
            }, { quoted: message });
        }
        catch (error) {
            console.error('[SUMMARIZE] Error:', error.message);
            await sock.sendMessage(chatId, { text: `❌ Summarize failed: ${error.message}`, ...channelInfo }, { quoted: message });
        }
        finally {
            try {
                fs.unlinkSync(tmpFile);
            }
            catch { }
        }
    }
};
