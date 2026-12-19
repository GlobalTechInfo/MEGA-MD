import { communityError } from '../lib/community.js';
export default {
    command: 'communityinfo',
    aliases: ['cinfo'],
    category: 'general',
    description: 'Show WhatsApp community info and linked groups',
    usage: '.communityinfo <community/group jid | list>',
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
                text: '🏘️ *COMMUNITY INFO*\n\nUsage: `.communityinfo <community or linked group jid>`\n`.communityinfo list` shows communities you are in.',
                ...channelInfo
            }, { quoted: message });
        }
        try {
            if (args[0].toLowerCase() === 'list') {
                const all = await sock.communityFetchAllParticipating();
                const entries = Object.values(all || {});
                if (!entries.length) {
                    return await sock.sendMessage(chatId, { text: '❌ You are not in any community.', ...channelInfo }, { quoted: message });
                }
                const text = `🏘️ *YOUR COMMUNITIES*\n\n${entries.map(c => `• ${c.subject} - ${c.id} (${c.participants?.length || 0} members)`).join('\n')}`;
                return await sock.sendMessage(chatId, { text, ...channelInfo }, { quoted: message });
            }
            const { communityJid, isCommunity, linkedGroups } = await sock.communityFetchLinkedGroups(args[0]);
            const meta = await sock.communityMetadata(communityJid);
            const groups = (linkedGroups || []).map(g => `• ${g.subject} - ${g.id} (${g.size || 0})`).join('\n') || 'none';
            const text = `🏘️ *COMMUNITY INFO*\n\n`
                + `• Subject: ${meta?.subject || 'unknown'}\n`
                + `• JID: ${communityJid}\n`
                + `• Description: ${meta?.desc || 'none'}\n`
                + `• Members: ${meta?.participants?.length || 0}\n`
                + `• Target is community: ${isCommunity ? 'yes' : 'no'}\n\n`
                + `*Linked groups:*\n${groups}`;
            await sock.sendMessage(chatId, { text, ...channelInfo }, { quoted: message });
        }
        catch (e) {
            console.error('[COMMUNITYINFO] Error:', e.message);
            await sock.sendMessage(chatId, { text: `❌ Failed to get community info: ${communityError(e)}`, ...channelInfo }, { quoted: message });
        }
    }
};
