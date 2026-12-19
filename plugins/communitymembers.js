import { extractParticipants, communityError } from '../lib/community.js';
const ACTIONS = ['add', 'remove', 'promote', 'demote'];
export default {
    command: 'communitymembers',
    aliases: ['cmembers'],
    category: 'owner',
    description: 'Manage WhatsApp community members and join requests',
    usage: '.communitymembers <add|remove|promote|demote> <community jid> <@user|number>',
    ownerOnly: true,
    groupOnly: false,
    adminOnly: false,
    isPrefixless: false,
    cooldown: 5,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const channelInfo = context.channelInfo || {};
        const action = args[0]?.toLowerCase();
        const HELP = '🏘️ *COMMUNITY MEMBERS*\n\n'
            + '• `.communitymembers add|remove|promote|demote <community jid> <@user|number>`\n'
            + '• `.communitymembers requests <community jid>`\n'
            + '• `.communitymembers approve|reject <community jid> <@user|number>`';
        try {
            if (action === 'requests') {
                if (!args[1]) return await sock.sendMessage(chatId, { text: HELP, ...channelInfo }, { quoted: message });
                const requests = await sock.communityRequestParticipantsList(args[1]);
                const text = requests?.length
                    ? requests.map(r => `• ${r.jid || r.id}`).join('\n')
                    : 'none';
                return await sock.sendMessage(chatId, { text: `🏘️ *JOIN REQUESTS* (${args[1]})\n\n${text}`, ...channelInfo }, { quoted: message });
            }
            if (!args[1]) return await sock.sendMessage(chatId, { text: HELP, ...channelInfo }, { quoted: message });
            const participants = extractParticipants(message, args.slice(2));
            if (!participants.length) {
                return await sock.sendMessage(chatId, { text: '❌ Mention or give at least one user.', ...channelInfo }, { quoted: message });
            }
            if (ACTIONS.includes(action)) {
                const results = await sock.communityParticipantsUpdate(args[1], participants, action);
                const lines = (results || []).map(r => `• ${r.jid || r.id}: ${r.status || 'unknown'}`).join('\n');
                return await sock.sendMessage(chatId, { text: `✅ ${action} in ${args[1]}:\n${lines || 'done'}`, ...channelInfo }, { quoted: message });
            }
            if (['approve', 'reject'].includes(action)) {
                const results = await sock.communityRequestParticipantsUpdate(args[1], participants, action);
                const lines = (results || []).map(r => `• ${r.jid || r.id}: ${r.status || 'unknown'}`).join('\n');
                return await sock.sendMessage(chatId, { text: `✅ ${action} requests in ${args[1]}:\n${lines || 'done'}`, ...channelInfo }, { quoted: message });
            }
            await sock.sendMessage(chatId, { text: HELP, ...channelInfo }, { quoted: message });
        }
        catch (e) {
            console.error('[COMMUNITYMEMBERS] Error:', e.message);
            await sock.sendMessage(chatId, { text: `❌ Community members action failed: ${communityError(e)}`, ...channelInfo }, { quoted: message });
        }
    }
};
