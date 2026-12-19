import { runBin } from '../lib/native.js';
import path from 'path';
import fs from 'fs';
export default {
    command: 'diff',
    aliases: ['textdiff', 'compare'],
    category: 'tools',
    description: 'Show the differences between two texts',
    usage: '.diff <text1> | <text2>\n.diff <text2> (replying to text1)',
    ownerOnly: false,
    groupOnly: false,
    adminOnly: false,
    isPrefixless: false,
    cooldown: 5,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const channelInfo = context.channelInfo || {};
        const quoted = message.message?.extendedTextMessage?.contextInfo?.quotedMessage;
        const quotedText = quoted?.conversation || quoted?.extendedTextMessage?.text || '';
        const full = args.join(' ');
        let a, b;
        if (full.includes('|')) {
            [a, b] = full.split('|');
        }
        else if (quotedText && full) {
            a = quotedText;
            b = full;
        }
        if (a === undefined || b === undefined) {
            return await sock.sendMessage(chatId, {
                text: '🆚 *DIFF*\n\nUsage:\n• `.diff old text | new text`\n• Reply to a message and send `.diff <new text>`',
                ...channelInfo
            }, { quoted: message });
        }
        const tempDir = path.join(process.cwd(), 'temp');
        fs.mkdirSync(tempDir, { recursive: true });
        const id = Date.now();
        const fileA = path.join(tempDir, `diff_a_${id}.txt`);
        const fileB = path.join(tempDir, `diff_b_${id}.txt`);
        try {
            fs.writeFileSync(fileA, a.trim().split('\n').join('\n'));
            fs.writeFileSync(fileB, b.trim().split('\n').join('\n'));
            const { stdout } = await runBin('diff', [fileA, fileB], { timeout: 30000 });
            await sock.sendMessage(chatId, {
                text: `🆚 *DIFF*\n\n\`\`\`\n${stdout.trim() || 'no differences'}\n\`\`\``,
                ...channelInfo
            }, { quoted: message });
        }
        catch (error) {
            console.error('[DIFF] Error:', error.message);
            await sock.sendMessage(chatId, {
                text: `❌ Diff failed: ${error.message}`,
                ...channelInfo
            }, { quoted: message });
        }
        finally {
            for (const f of [fileA, fileB]) {
                try {
                    fs.unlinkSync(f);
                }
                catch { }
            }
        }
    }
};
