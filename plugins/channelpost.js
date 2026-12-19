import { resolveChannelJid, channelError, getServerId } from '../lib/channel.js';
export default {
    command: 'channelpost',
    aliases: ['chpost'],
    category: 'owner',
    description: 'Post, edit or delete a WhatsApp channel post',
    usage: '.channelpost <jid> [edit|delete] <text>',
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
                text: '📢 *CHANNEL POST*\n\n• `.channelpost <jid> <text>`\n• `.channelpost <jid> edit <text>` (reply to the post)\n• `.channelpost <jid> delete` (reply to the post)',
                ...channelInfo
            }, { quoted: message });
        }
        try {
            const jid = await resolveChannelJid(sock, args[0]);
            if (!jid) {
                return await sock.sendMessage(chatId, { text: `❌ No channel found for *${args[0]}*`, ...channelInfo }, { quoted: message });
            }
            const action = ['edit', 'delete'].includes(args[1]?.toLowerCase()) ? args[1].toLowerCase() : 'post';
            if (action === 'post') {
                const text = args.slice(1).join(' ');
                if (!text) {
                    return await sock.sendMessage(chatId, { text: '❌ Give me the text to post.', ...channelInfo }, { quoted: message });
                }
                const sent = await sock.sendMessage(jid, { text });
                return await sock.sendMessage(chatId, {
                    text: `✅ Posted to ${jid}.\n• Message id: ${sent?.key?.id || 'unknown'}\n• Server id: ${sent?.key?.server_id || 'pending ack'}`,
                    ...channelInfo
                }, { quoted: message });
            }
            const quoted = message.quoted;
            if (!quoted?.id) {
                return await sock.sendMessage(chatId, { text: `❌ Reply to the channel post you want to ${action}.`, ...channelInfo }, { quoted: message });
            }
            const serverId = quoted.fakeObj?.key?.server_id || getServerId(quoted.id);
            const key = { remoteJid: jid, fromMe: quoted.fromMe, id: quoted.id, ...(serverId ? { server_id: serverId } : {}) };
            if (action === 'edit') {
                const text = args.slice(2).join(' ');
                if (!text) {
                    return await sock.sendMessage(chatId, { text: '❌ Give me the new text.', ...channelInfo }, { quoted: message });
                }
                await sock.sendMessage(jid, { text, edit: key });
            }
            else {
                await sock.sendMessage(jid, { delete: key });
            }
            await sock.sendMessage(chatId, { text: `✅ Post ${action} done in ${jid}.`, ...channelInfo }, { quoted: message });
        }
        catch (e) {
            console.error('[CHANNELPOST] Error:', e.message);
            await sock.sendMessage(chatId, { text: `❌ Channel post failed: ${channelError(e)}`, ...channelInfo }, { quoted: message });
        }
    }
};
