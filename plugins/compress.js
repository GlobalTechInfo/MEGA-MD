import sharp from 'sharp';
import { getImageBuffer, formatBytes } from '../lib/imgutil.js';
export default {
    command: 'compress',
    aliases: ['imgcompress', 'reduce'],
    category: 'tools',
    description: 'Compress an image with a quality setting',
    usage: '.compress [quality 10-100] (reply to an image)',
    ownerOnly: false,
    groupOnly: false,
    adminOnly: false,
    isPrefixless: false,
    cooldown: 5,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const channelInfo = context.channelInfo || {};
        const quality = Math.min(100, Math.max(10, parseInt(args[0], 10) || 60));
        const buf = await getImageBuffer(message);
        if (!buf) {
            return await sock.sendMessage(chatId, {
                text: '🗜️ *COMPRESS*\n\nReply to an image with `.compress [quality]`\n_Quality: 10-100, default 60_',
                ...channelInfo
            }, { quoted: message });
        }
        try {
            const out = await sharp(buf).jpeg({ quality, mozjpeg: true }).toBuffer();
            const saved = Math.max(0, 100 - Math.round((out.length / buf.length) * 100));
            await sock.sendMessage(chatId, {
                image: out,
                caption: `🗜️ *Compressed*\n\n• Quality: ${quality}\n• Before: ${formatBytes(buf.length)}\n• After: ${formatBytes(out.length)}\n• Saved: ${saved}%`,
                ...channelInfo
            }, { quoted: message });
        }
        catch (error) {
            console.error('[COMPRESS] Error:', error.message);
            await sock.sendMessage(chatId, { text: `❌ Compression failed: ${error.message}`, ...channelInfo }, { quoted: message });
        }
    }
};
