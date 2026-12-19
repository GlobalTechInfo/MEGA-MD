export default {
    command: 'username',
    aliases: ['myusername'],
    category: 'general',
    description: 'Show your WhatsApp username',
    usage: '.username',
    ownerOnly: false,
    groupOnly: false,
    adminOnly: false,
    isPrefixless: false,
    cooldown: 5,
    async handler(sock, message, _args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const channelInfo = context.channelInfo || {};
        try {
            const { username, state, key } = await sock.getUsername();
            if (!username) {
                return await sock.sendMessage(chatId, {
                    text: '❌ You have no username set.\n\nUse `.setusername <name>` to claim one.',
                    ...channelInfo
                }, { quoted: message });
            }
            await sock.sendMessage(chatId, {
                text: `👤 *YOUR USERNAME*\n\n• Username: ${username}\n• State: ${state || 'unknown'}\n• Key: ${key || 'none'}`,
                ...channelInfo
            }, { quoted: message });
        }
        catch (e) {
            console.error('[USERNAME] Error:', e.message);
            await sock.sendMessage(chatId, {
                text: `❌ Failed to get username: ${e.message}`,
                ...channelInfo
            }, { quoted: message });
        }
    }
};
