import { resolveChannelJid, channelError } from '../lib/channel.js';
export default {
    command: 'channelinfo',
    aliases: ['chinfo'],
    category: 'general',
    description: 'Show WhatsApp channel info',
    usage: '.channelinfo <channel jid | invite link>',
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
                text: '📢 *CHANNEL INFO*\n\nUsage: `.channelinfo <channel jid | invite link>`',
                ...channelInfo
            }, { quoted: message });
        }
        try {
            const jid = await resolveChannelJid(sock, args[0]);
            if (!jid) {
                return await sock.sendMessage(chatId, { text: `❌ No channel found for *${args[0]}*`, ...channelInfo }, { quoted: message });
            }
            const meta = await sock.newsletterMetadata('jid', jid);
            if (!meta) {
                return await sock.sendMessage(chatId, { text: `❌ No channel found for *${jid}*`, ...channelInfo }, { quoted: message });
            }
            const [{ subscribers }, admins] = await Promise.all([
                sock.newsletterSubscribers(jid),
                sock.newsletterAdminCount(jid)
            ]);
            const text = `📢 *CHANNEL INFO*\n\n`
                + `• Name: ${meta.name || 'unknown'}\n`
                + `• JID: ${meta.id}\n`
                + `• Description: ${meta.description || 'none'}\n`
                + `• Subscribers: ${subscribers ?? meta.subscribers ?? 'unknown'}\n`
                + `• Admins: ${admins ?? 'unknown'}\n`
                + `• Verification: ${meta.verification || 'none'}\n`
                + `• Muted: ${meta.mute_state || 'no'}\n`
                + `• Invite: https://whatsapp.com/channel/${meta.invite || ''}`;
            await sock.sendMessage(chatId, { text, ...channelInfo }, { quoted: message });
        }
        catch (e) {
            console.error('[CHANNELINFO] Error:', e.message);
            await sock.sendMessage(chatId, { text: `❌ Failed to get channel info: ${channelError(e)}`, ...channelInfo }, { quoted: message });
        }
    }
};
