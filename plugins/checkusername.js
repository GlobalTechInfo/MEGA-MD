import { checkUsername, describeUsernameError } from '../lib/username.js';
export default {
    command: 'checkusername',
    aliases: ['usernamecheck'],
    category: 'general',
    description: 'Check if a WhatsApp username is available',
    usage: '.checkusername <name>',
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
                text: '📝 *CHECK USERNAME*\n\nUsage: `.checkusername <name>`',
                ...channelInfo
            }, { quoted: message });
        }
        const { username, error, hint } = checkUsername(args[0]);
        if (error) {
            return await sock.sendMessage(chatId, {
                text: `❌ Invalid username: ${hint}`,
                ...channelInfo
            }, { quoted: message });
        }
        try {
            const { available, suggestions } = await sock.checkUsernameAvailability(username);
            const text = available
                ? `✅ *${username}* is available! Claim it with \`.setusername ${username}\``
                : `❌ *${username}* is not available.${suggestions?.length ? `\n\nTry one of these:\n${suggestions.map(s => `• ${s}`).join('\n')}` : ''}`;
            await sock.sendMessage(chatId, { text, ...channelInfo }, { quoted: message });
        }
        catch (e) {
            console.error('[CHECKUSERNAME] Error:', e.message);
            await sock.sendMessage(chatId, {
                text: `❌ Failed to check username: ${describeUsernameError(e)}`,
                ...channelInfo
            }, { quoted: message });
        }
    }
};
