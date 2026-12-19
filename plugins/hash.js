import { downloadMediaMessage } from '@whiskeysockets/baileys';
import { runBin } from '../lib/native.js';
import path from 'path';
import fs from 'fs';
const ALGOS = ['md5', 'sha1', 'sha256', 'crc32'];
export default {
    command: 'hash',
    aliases: ['checksum'],
    category: 'tools',
    description: 'Hash text or a replied file (md5, sha1, sha256, crc32)',
    usage: '.hash [md5|sha1|sha256|crc32] <text or reply to a file>',
    ownerOnly: false,
    groupOnly: false,
    adminOnly: false,
    isPrefixless: false,
    cooldown: 5,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const channelInfo = context.channelInfo || {};
        const algo = ALGOS.includes(args[0]?.toLowerCase()) ? args[0].toLowerCase() : 'sha256';
        if (ALGOS.includes(args[0]?.toLowerCase()))
            args = args.slice(1);
        const quoted = message.message?.extendedTextMessage?.contextInfo?.quotedMessage || null;
        const hasMedia = !!(quoted?.documentMessage || quoted?.imageMessage || quoted?.videoMessage || quoted?.audioMessage);
        const text = args.join(' ');
        if (!hasMedia && !text) {
            return await sock.sendMessage(chatId, {
                text: '🔐 *HASH*\n\nUsage:\n• `.hash <text>`\n• `.hash md5 <text>`\n• Reply to a file with `.hash sha256`\n\n_Algorithms: md5, sha1, sha256 (default), crc32_',
                ...channelInfo
            }, { quoted: message });
        }
        try {
            let digest;
            if (hasMedia) {
                const tmpDir = path.join(process.cwd(), 'temp');
                fs.mkdirSync(tmpDir, { recursive: true });
                const tmpFile = path.join(tmpDir, `hash_in_${Date.now()}`);
                try {
                    const buf = await downloadMediaMessage({ message: quoted }, 'buffer', {});
                    fs.writeFileSync(tmpFile, buf);
                    const { stdout } = await runBin('hash', [algo, '--file', tmpFile]);
                    digest = stdout.trim();
                }
                finally {
                    try {
                        fs.unlinkSync(tmpFile);
                    }
                    catch { }
                }
            }
            else {
                const { stdout } = await runBin('hash', [algo, text]);
                digest = stdout.trim();
            }
            await sock.sendMessage(chatId, {
                text: `🔐 *${algo.toUpperCase()}*\n\n\`${digest}\``,
                ...channelInfo
            }, { quoted: message });
        }
        catch (error) {
            console.error('[HASH] Error:', error.message);
            await sock.sendMessage(chatId, {
                text: `❌ Hashing failed: ${error.message}`,
                ...channelInfo
            }, { quoted: message });
        }
    }
};
