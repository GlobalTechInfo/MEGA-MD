import { describeUsernameError } from '../lib/username.js';
export default {
    command: 'usernamekey',
    aliases: ['setusernamekey', 'delusernamekey'],
    category: 'owner',
    description: 'Set or remove your username key',
    usage: '.usernamekey <4 digits | 6 letters/digits | off>',
    ownerOnly: true,
    groupOnly: false,
    adminOnly: false,
    isPrefixless: false,
    cooldown: 5,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const channelInfo = context.channelInfo || {};
        const arg = args[0]?.trim();
        if (!arg) {
            return await sock.sendMessage(chatId, {
                text: '🔑 *USERNAME KEY*\n\nUsage:\n• `.usernamekey 4821` (4 digits)\n• `.usernamekey AB12CD` (6 letters/digits)\n• `.usernamekey off` to remove',
                ...channelInfo
            }, { quoted: message });
        }
        try {
            if (['off', 'remove', 'delete'].includes(arg.toLowerCase())) {
                await sock.removeUsernameKey();
                await sock.sendMessage(chatId, { text: '✅ Username key removed.', ...channelInfo }, { quoted: message });
                return;
            }
            const key = arg.toUpperCase();
            if (!/^\d{4}$/.test(key) && !/^[A-Z0-9]{6}$/.test(key)) {
                return await sock.sendMessage(chatId, {
                    text: '❌ Invalid key: use 4 digits or 6 uppercase letters/digits.',
                    ...channelInfo
                }, { quoted: message });
            }
            await sock.setUsernameKey(key);
            await sock.sendMessage(chatId, { text: `✅ Username key set to *${key}*.`, ...channelInfo }, { quoted: message });
        }
        catch (e) {
            console.error('[USERNAMEKEY] Error:', e.message);
            await sock.sendMessage(chatId, {
                text: `❌ Failed to update username key: ${describeUsernameError(e)}`,
                ...channelInfo
            }, { quoted: message });
        }
    }
};
