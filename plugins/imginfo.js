import sharp from 'sharp';
import { getImageBuffer, formatBytes } from '../lib/imgutil.js';
export default {
    command: 'imginfo',
    aliases: ['imageinfo', 'imgmeta'],
    category: 'tools',
    description: 'Show image format, size, dimensions and metadata',
    usage: '.imginfo (reply to an image)',
    ownerOnly: false,
    groupOnly: false,
    adminOnly: false,
    isPrefixless: false,
    cooldown: 5,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const channelInfo = context.channelInfo || {};
        const buf = await getImageBuffer(message);
        if (!buf) {
            return await sock.sendMessage(chatId, {
                text: '🖼️ *IMAGE INFO*\n\nReply to an image with `.imginfo`',
                ...channelInfo
            }, { quoted: message });
        }
        try {
            const meta = await sharp(buf).metadata();
            await sock.sendMessage(chatId, {
                text: `🖼️ *IMAGE INFO*\n\n`
                    + `• Format: ${meta.format || 'unknown'}\n`
                    + `• Dimensions: ${meta.width || '?'} x ${meta.height || '?'}${meta.orientation ? ` (orientation ${meta.orientation})` : ''}\n`
                    + `• Channels: ${meta.channels || '?'} | Alpha: ${meta.hasAlpha ? 'yes' : 'no'}\n`
                    + `• Color space: ${meta.space || '?'} | Depth: ${meta.depth || '?'}\n`
                    + `• Size: ${formatBytes(buf.length)}\n`
                    + `• EXIF: ${meta.exif ? formatBytes(meta.exif.length) : 'none'} | ICC: ${meta.icc ? formatBytes(meta.icc.length) : 'none'}\n`
                    + `• Animated: ${meta.pages > 1 ? `yes (${meta.pages} pages)` : 'no'}`,
                ...channelInfo
            }, { quoted: message });
        }
        catch (error) {
            console.error('[IMGINFO] Error:', error.message);
            await sock.sendMessage(chatId, { text: `❌ Could not read image: ${error.message}`, ...channelInfo }, { quoted: message });
        }
    }
};
