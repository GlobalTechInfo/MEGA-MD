import { runBin } from '../lib/native.js';
const SCHEMES = ['base32', 'base58', 'base85', 'hex'];
export default {
    command: 'encode',
    aliases: ['decode', 'base32', 'base58', 'base85'],
    category: 'tools',
    description: 'Encode or decode text as base32, base58, base85 or hex',
    usage: '.encode <base32|base58|base85|hex> [decode] <text>',
    ownerOnly: false,
    groupOnly: false,
    adminOnly: false,
    isPrefixless: false,
    cooldown: 5,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const channelInfo = context.channelInfo || {};
        const raw = (context.rawText || '').toLowerCase();
        let scheme = args[0]?.toLowerCase();
        if (!SCHEMES.includes(scheme))
            scheme = 'base32';
        else
            args = args.slice(1);
        const quoted = message.message?.extendedTextMessage?.contextInfo?.quotedMessage;
        const quotedText = quoted?.conversation || quoted?.extendedTextMessage?.text || '';
        let mode = 'encode';
        if (args[0]?.toLowerCase() === 'decode') {
            mode = 'decode';
            args = args.slice(1);
        }
        else if (raw.startsWith('.decode')) {
            mode = 'decode';
        }
        const input = args.join(' ') || quotedText;
        if (!input) {
            return await sock.sendMessage(chatId, {
                text: '🔤 *ENCODE / DECODE*\n\nUsage:\n• `.encode base32 hello`\n• `.encode hex decode 68656c6c6f`\n\n_Schemes: base32, base58, base85, hex_',
                ...channelInfo
            }, { quoted: message });
        }
        try {
            const { stdout } = await runBin('encode', [scheme, mode, input]);
            await sock.sendMessage(chatId, {
                text: `🔤 *${scheme.toUpperCase()} ${mode.toUpperCase()}*\n\n\`${stdout.trim()}\``,
                ...channelInfo
            }, { quoted: message });
        }
        catch (error) {
            console.error('[ENCODE] Error:', error.message);
            await sock.sendMessage(chatId, {
                text: `❌ ${mode} failed: ${error.message}`,
                ...channelInfo
            }, { quoted: message });
        }
    }
};
