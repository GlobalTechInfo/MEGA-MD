import { resolveChannelJid, channelError } from '../lib/channel.js';
const ACTIONS = ['unfollow', 'unmute', 'follow', 'mute'];
export default {
    command: 'channelfollow',
    aliases: ['followchannel', 'unfollowchannel', 'mutechannel', 'unmutechannel'],
    category: 'general',
    description: 'Follow, unfollow, mute or unmute a WhatsApp channel',
    usage: '.channelfollow <channel jid | invite link> [follow|unfollow|mute|unmute]',
    ownerOnly: true,
    groupOnly: false,
    adminOnly: false,
    isPrefixless: false,
    cooldown: 5,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const channelInfo = context.channelInfo || {};
        const raw = (context.rawText || '').toLowerCase();
        let action = args[1]?.toLowerCase();
        if (!action) {
            action = ACTIONS.find(a => raw.includes(a));
        }
        if (!args[0] || !action || !ACTIONS.includes(action)) {
            return await sock.sendMessage(chatId, {
                text: '📢 *FOLLOW CHANNEL*\n\nUsage:\n• `.channelfollow <jid|link> follow`\n• `.channelfollow <jid|link> unfollow`\n• `.channelfollow <jid|link> mute`\n• `.channelfollow <jid|link> unmute`',
                ...channelInfo
            }, { quoted: message });
        }
        try {
            const jid = await resolveChannelJid(sock, args[0]);
            if (!jid) {
                return await sock.sendMessage(chatId, { text: `❌ No channel found for *${args[0]}*`, ...channelInfo }, { quoted: message });
            }
            const actions = {
                follow: () => sock.newsletterFollow(jid),
                unfollow: () => sock.newsletterUnfollow(jid),
                mute: () => sock.newsletterMute(jid),
                unmute: () => sock.newsletterUnmute(jid)
            };
            await actions[action]();
            await sock.sendMessage(chatId, { text: `✅ Channel *${jid}*: ${action} done.`, ...channelInfo }, { quoted: message });
        }
        catch (e) {
            console.error('[CHANNELFOLLOW] Error:', e.message);
            await sock.sendMessage(chatId, { text: `❌ Failed to ${action} channel: ${channelError(e)}`, ...channelInfo }, { quoted: message });
        }
    }
};
