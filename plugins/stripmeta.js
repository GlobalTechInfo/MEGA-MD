import sharp from 'sharp';
import { getImageBuffer, formatBytes } from '../lib/imgutil.js';
export default {
    command: 'stripmeta',
    aliases: ['strip', 'cleanmeta'],
    category: 'tools',
    description: 'Strip EXIF and other metadata from an image',
    usage: '.stripmeta (reply to an image)',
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
                text: '🧹 *STRIP METADATA*\n\nReply to an image with `.stripmeta`',
                ...channelInfo
            }, { quoted: message });
        }
        try {
            const meta = await sharp(buf).metadata();
            const removed = [];
            if (meta.exif) removed.push('EXIF');
            if (meta.icc) removed.push('ICC');
            if (meta.xmp) removed.push('XMP');
            if (meta.iptc) removed.push('IPTC');
            const outFormat = ['jpeg', 'png', 'webp'].includes(meta.format) ? meta.format : 'jpeg';
            const out = await sharp(buf).rotate().toFormat(outFormat).toBuffer();
            const caption = `🧹 *Metadata stripped*\n\n• Removed: ${removed.join(', ') || 'none found'}\n• Format: ${outFormat}\n• Before: ${formatBytes(buf.length)}\n• After: ${formatBytes(out.length)}`;
            if (['jpeg', 'png'].includes(outFormat)) {
                await sock.sendMessage(chatId, { image: out, caption, ...channelInfo }, { quoted: message });
            }
            else {
                await sock.sendMessage(chatId, { document: out, mimetype: `image/${outFormat}`, fileName: `clean.${outFormat}`, caption, ...channelInfo }, { quoted: message });
            }
        }
        catch (error) {
            console.error('[STRIPMETA] Error:', error.message);
            await sock.sendMessage(chatId, { text: `❌ Strip failed: ${error.message}`, ...channelInfo }, { quoted: message });
        }
    }
};
