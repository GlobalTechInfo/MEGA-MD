import { describeUsernameError } from '../lib/username.js';
export default {
    command: 'removeusername',
    aliases: ['delusername'],
    category: 'owner',
    description: 'Remove your WhatsApp username',
    usage: '.removeusername',
    ownerOnly: true,
    groupOnly: false,
    adminOnly: false,
    isPrefixless: false,
    cooldown: 5,
    async handler(sock, message, _args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const channelInfo = context.channelInfo || {};
        try {
            await sock.removeUsername();
            await sock.sendMessage(chatId, {
                text: '✅ Username removed.',
                ...channelInfo
            }, { quoted: message });
        }
        catch (e) {
            console.error('[REMOVEUSERNAME] Error:', e.message);
            await sock.sendMessage(chatId, {
                text: `❌ Failed to remove username: ${describeUsernameError(e)}`,
                ...channelInfo
            }, { quoted: message });
        }
    }
};
