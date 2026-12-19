import sharp from 'sharp';
import { getImageBuffer } from '../lib/imgutil.js';
export default {
    command: 'rotate',
    aliases: ['imgrotate'],
    category: 'tools',
    description: 'Rotate an image by an angle',
    usage: '.rotate <degrees> (reply to an image)',
    ownerOnly: false,
    groupOnly: false,
    adminOnly: false,
    isPrefixless: false,
    cooldown: 5,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const channelInfo = context.channelInfo || {};
        const deg = parseInt(args[0], 10);
        const buf = await getImageBuffer(message);
        if (!buf || isNaN(deg)) {
            return await sock.sendMessage(chatId, {
                text: '🔄 *ROTATE*\n\nReply to an image with `.rotate <degrees>`\nExample: `.rotate 90`',
                ...channelInfo
            }, { quoted: message });
        }
        try {
            const out = await sharp(buf).rotate(deg).jpeg({ quality: 90 }).toBuffer();
            await sock.sendMessage(chatId, {
                image: out,
                caption: `🔄 Rotated by ${deg}°`,
                ...channelInfo
            }, { quoted: message });
        }
        catch (error) {
            console.error('[ROTATE] Error:', error.message);
            await sock.sendMessage(chatId, { text: `❌ Rotate failed: ${error.message}`, ...channelInfo }, { quoted: message });
        }
    }
};
