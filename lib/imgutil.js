import { downloadMediaMessage } from '@whiskeysockets/baileys';

export async function getImageBuffer(message) {
    const quoted = message.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const imageMessage = quoted?.imageMessage || message.message?.imageMessage;
    if (!imageMessage)
        return null;
    return downloadMediaMessage({ message: { imageMessage } }, 'buffer', {});
}

export function formatBytes(n) {
    if (!Number.isFinite(n)) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    let value = n;
    let unit = 0;
    while (value >= 1024 && unit < units.length - 1) {
        value /= 1024;
        unit++;
    }
    return `${value.toFixed(value >= 10 || unit === 0 ? 0 : 1)} ${units[unit]}`;
}
