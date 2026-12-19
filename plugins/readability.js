import { downloadMediaMessage } from '@whiskeysockets/baileys';
import { runPy } from '../lib/native.js';
import path from 'path';
import fs from 'fs';
export default {
    command: 'readability',
    aliases: ['readinglevel', 'flesch'],
    category: 'tools',
    description: 'Readability score of a text (Flesch)',
    usage: '.readability <text or reply to a text/file>',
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
                text: '📖 *READABILITY*\n\nUsage:\n• `.readability <text>`\n• Reply to a text or document with `.readability`',
                ...channelInfo
            }, { quoted: message });
        }
        const tempDir = path.join(process.cwd(), 'temp');
        fs.mkdirSync(tempDir, { recursive: true });
        const tmpFile = path.join(tempDir, `read_${Date.now()}.txt`);
        try {
            if (quoted?.documentMessage) {
                const buf = await downloadMediaMessage({ message: { documentMessage: quoted.documentMessage } }, 'buffer', {});
                fs.writeFileSync(tmpFile, buf);
            }
            else {
                fs.writeFileSync(tmpFile, text);
            }
            const { stdout } = await runPy('textsum.py', ['readability', '--file', tmpFile], { timeout: 30000 });
            const data = JSON.parse(stdout.trim());
            if (data.error) {
                return await sock.sendMessage(chatId, { text: `❌ ${data.error}`, ...channelInfo }, { quoted: message });
            }
            await sock.sendMessage(chatId, {
                text: `📖 *READABILITY*\n\n`
                    + `• Flesch ease: ${data.ease} (${data.level})\n`
                    + `• Grade level: ${data.grade}\n`
                    + `• Words: ${data.words} | Sentences: ${data.sentences}\n`
                    + `• Avg words/sentence: ${data.avgWordsPerSentence}\n`
                    + `• Syllables: ${data.syllables}`,
                ...channelInfo
            }, { quoted: message });
        }
        catch (error) {
            console.error('[READABILITY] Error:', error.message);
            await sock.sendMessage(chatId, { text: `❌ Readability failed: ${error.message}`, ...channelInfo }, { quoted: message });
        }
        finally {
            try {
                fs.unlinkSync(tmpFile);
            }
            catch { }
        }
    }
};
