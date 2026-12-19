import { resolveChannelJid, channelError, getServerId } from '../lib/channel.js';
export default {
    command: 'channelreact',
    aliases: ['chreact', 'reactchannel'],
    category: 'owner',
    description: 'React to a WhatsApp channel post',
    usage: '.channelreact <jid> [emoji] (reply to the post)',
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
                text: '📢 *CHANNEL REACT*\n\nReply to a channel post with:\n`.channelreact <jid> [emoji]`\n\n_Omit the emoji to remove your reaction._',
                ...channelInfo
            }, { quoted: message });
        }
        try {
            const jid = await resolveChannelJid(sock, args[0]);
            if (!jid) {
                return await sock.sendMessage(chatId, { text: `❌ No channel found for *${args[0]}*`, ...channelInfo }, { quoted: message });
            }
            const quoted = message.quoted;
            const serverId = args[2] || (quoted?.id ? quoted.fakeObj?.key?.server_id || getServerId(quoted.id) : undefined);
            if (!serverId) {
                return await sock.sendMessage(chatId, { text: '❌ Reply to the post (or pass its server id) first.', ...channelInfo }, { quoted: message });
            }
            await sock.newsletterReactMessage(jid, serverId, args[1]);
            await sock.sendMessage(chatId, {
                text: args[1] ? `✅ Reacted with ${args[1]} to post ${serverId}.` : `✅ Reaction removed from post ${serverId}.`,
                ...channelInfo
            }, { quoted: message });
        }
        catch (e) {
            console.error('[CHANNELREACT] Error:', e.message);
            await sock.sendMessage(chatId, { text: `❌ Channel reaction failed: ${channelError(e)}`, ...channelInfo }, { quoted: message });
        }
    }
};
