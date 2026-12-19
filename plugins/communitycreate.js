import { extractParticipants, communityError } from '../lib/community.js';
export default {
    command: 'communitycreate',
    aliases: ['mkcommunity'],
    category: 'owner',
    description: 'Create a WhatsApp community or a group inside one',
    usage: '.communitycreate <subject> | <description>',
    ownerOnly: true,
    groupOnly: false,
    adminOnly: false,
    isPrefixless: false,
    cooldown: 5,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const channelInfo = context.channelInfo || {};
        try {
            if (args[0]?.toLowerCase() === 'group') {
                const communityJid = args[1];
                const subject = args[2];
                if (!communityJid || !subject) {
                    return await sock.sendMessage(chatId, {
                        text: '🏘️ *CREATE COMMUNITY GROUP*\n\nUsage: `.communitycreate group <community jid> <subject> [@users or numbers]`',
                        ...channelInfo
                    }, { quoted: message });
                }
                const participants = extractParticipants(message, args.slice(3));
                const group = await sock.communityCreateGroup(subject, participants, communityJid);
                return await sock.sendMessage(chatId, { text: `✅ Group created inside ${communityJid}:\n• ${group?.subject}\n• ${group?.id}`, ...channelInfo }, { quoted: message });
            }
            const text = args.join(' ');
            const [subject, description] = text.split('|').map(s => s?.trim());
            if (!subject) {
                return await sock.sendMessage(chatId, {
                    text: '🏘️ *CREATE COMMUNITY*\n\nUsage:\n• `.communitycreate <subject> | <description>`\n• `.communitycreate group <community jid> <subject> [@users]`',
                    ...channelInfo
                }, { quoted: message });
            }
            const community = await sock.communityCreate(subject, description || '');
            if (!community) {
                return await sock.sendMessage(chatId, {
                    text: '⚠️ Could not read the result. The community may exist anyway, check your WhatsApp before retrying.',
                    ...channelInfo
                }, { quoted: message });
            }
            await sock.sendMessage(chatId, {
                text: `✅ Community created!\n\n• Subject: ${community.subject}\n• JID: ${community.id}`,
                ...channelInfo
            }, { quoted: message });
        }
        catch (e) {
            console.error('[COMMUNITYCREATE] Error:', e.message);
            await sock.sendMessage(chatId, { text: `❌ Failed to create community: ${communityError(e)}`, ...channelInfo }, { quoted: message });
        }
    }
};
