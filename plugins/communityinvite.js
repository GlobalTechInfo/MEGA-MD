import { inviteCode, communityError } from '../lib/community.js';
export default {
    command: 'communityinvite',
    aliases: ['cinvite'],
    category: 'general',
    description: 'Get, revoke, inspect or accept a community invite',
    usage: '.communityinvite <jid|code|link> [code|revoke|info|join]',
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
                text: '🏘️ *COMMUNITY INVITE*\n\n'
                    + '• `.communityinvite <community jid>` - get the invite code\n'
                    + '• `.communityinvite <community jid> revoke` - revoke and get a new code\n'
                    + '• `.communityinvite <code|link> info` - inspect an invite\n'
                    + '• `.communityinvite <code|link> join` - accept an invite',
                ...channelInfo
            }, { quoted: message });
        }
        try {
            const action = args[1]?.toLowerCase();
            if (['join', 'revoke'].includes(action) && !context.isOwnerOrSudoCheck) {
                return await sock.sendMessage(chatId, { text: '❌ Only the bot owner can do that.', ...channelInfo }, { quoted: message });
            }
            if (action === 'info') {
                const info = await sock.communityGetInviteInfo(inviteCode(args[0]));
                return await sock.sendMessage(chatId, {
                    text: `🏘️ *INVITE INFO*\n\n• Subject: ${info?.subject || 'unknown'}\n• JID: ${info?.id || 'unknown'}\n• Members: ${info?.size || info?.participants?.length || 'unknown'}`,
                    ...channelInfo
                }, { quoted: message });
            }
            if (action === 'join') {
                const joinedJid = await sock.communityAcceptInvite(inviteCode(args[0]));
                return await sock.sendMessage(chatId, { text: `✅ Joined community: ${joinedJid}`, ...channelInfo }, { quoted: message });
            }
            if (action === 'revoke') {
                const code = await sock.communityRevokeInvite(args[0]);
                return await sock.sendMessage(chatId, { text: `✅ New invite code for ${args[0]}:\nhttps://chat.whatsapp.com/${code}`, ...channelInfo }, { quoted: message });
            }
            const code = await sock.communityInviteCode(args[0]);
            await sock.sendMessage(chatId, { text: `🏘️ Invite code for ${args[0]}:\nhttps://chat.whatsapp.com/${code}`, ...channelInfo }, { quoted: message });
        }
        catch (e) {
            console.error('[COMMUNITYINVITE] Error:', e.message);
            await sock.sendMessage(chatId, { text: `❌ Community invite action failed: ${communityError(e)}`, ...channelInfo }, { quoted: message });
        }
    }
};
