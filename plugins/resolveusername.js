export default {
    command: 'resolveusername',
    aliases: ['findusername', 'lookupusername'],
    category: 'general',
    description: 'Find a WhatsApp account by username',
    usage: '.resolveusername <name> [key]',
    ownerOnly: false,
    groupOnly: false,
    adminOnly: false,
    isPrefixless: false,
    cooldown: 5,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const channelInfo = context.channelInfo || {};
        if (!args[0]) {
            return await sock.sendMessage(chatId, {
                text: '🔍 *RESOLVE USERNAME*\n\nUsage: `.resolveusername <name> [key]`\nExample: `.resolveusername jane.doe`',
                ...channelInfo
            }, { quoted: message });
        }
        try {
            const result = await sock.resolveUsername(args[0], args[1] ? { key: args[1] } : {});
            if (result === null) {
                return await sock.sendMessage(chatId, {
                    text: `❌ No account found for *${args[0]}*`,
                    ...channelInfo
                }, { quoted: message });
            }
            if ('keyRequired' in result) {
                return await sock.sendMessage(chatId, {
                    text: `🔑 *${args[0]}* is protected by a username key.\n\nRetry with: \`.resolveusername ${args[0]} <key>\``,
                    ...channelInfo
                }, { quoted: message });
            }
            await sock.sendMessage(chatId, {
                text: `✅ *${args[0]}* belongs to:\n• LID: ${result.lid}`,
                ...channelInfo
            }, { quoted: message });
        }
        catch (e) {
            console.error('[RESOLVEUSERNAME] Error:', e.message);
            await sock.sendMessage(chatId, {
                text: `❌ Failed to resolve username: ${e.message}`,
                ...channelInfo
            }, { quoted: message });
        }
    }
};
