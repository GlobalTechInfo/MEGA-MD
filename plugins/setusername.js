import { checkUsername, describeUsernameError } from '../lib/username.js';
export default {
    command: 'setusername',
    aliases: ['claimusername'],
    category: 'owner',
    description: 'Set your WhatsApp username',
    usage: '.setusername <name>',
    ownerOnly: true,
    groupOnly: false,
    adminOnly: false,
    isPrefixless: false,
    cooldown: 5,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const channelInfo = context.channelInfo || {};
        if (!args[0]) {
            return await sock.sendMessage(chatId, {
                text: '📝 *SET USERNAME*\n\nUsage: `.setusername <name>`\nExample: `.setusername jane.doe`\n\n_3-35 chars, letters, digits, `_` and `.` only._',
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
            await sock.setUsername(username);
            await sock.sendMessage(chatId, {
                text: `✅ Username set to *${username}*`,
                ...channelInfo
            }, { quoted: message });
        }
        catch (e) {
            console.error('[SETUSERNAME] Error:', e.message);
            await sock.sendMessage(chatId, {
                text: `❌ Failed to set username: ${describeUsernameError(e)}`,
                ...channelInfo
            }, { quoted: message });
        }
    }
};
