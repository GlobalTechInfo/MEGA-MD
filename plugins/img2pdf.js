import sharp from 'sharp';
import { getImageBuffer, formatBytes } from '../lib/imgutil.js';
import { buildPdf } from '../lib/pdf.js';
export default {
    command: 'img2pdf',
    aliases: ['topdf', 'imagepdf'],
    category: 'tools',
    description: 'Convert an image into a PDF document',
    usage: '.img2pdf (reply to an image)',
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
                text: '📄 *IMAGE TO PDF*\n\nReply to an image with `.img2pdf`',
                ...channelInfo
            }, { quoted: message });
        }
        try {
            const jpeg = await sharp(buf).toColourspace('srgb').jpeg({ quality: 85 }).toBuffer();
            const { width, height } = await sharp(jpeg).metadata();
            const pdf = buildPdf(jpeg, width, height);
            await sock.sendMessage(chatId, {
                document: pdf,
                mimetype: 'application/pdf',
                fileName: 'image.pdf',
                caption: `📄 Converted to PDF (${width} x ${height}, ${formatBytes(pdf.length)})`,
                ...channelInfo
            }, { quoted: message });
        }
        catch (error) {
            console.error('[IMG2PDF] Error:', error.message);
            await sock.sendMessage(chatId, { text: `❌ Conversion failed: ${error.message}`, ...channelInfo }, { quoted: message });
        }
    }
};
