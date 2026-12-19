import { communityError } from '../lib/community.js';
export default {
    command: 'communitymanage',
    aliases: ['cmanage'],
    category: 'owner',
    description: 'Manage a WhatsApp community you own',
    usage: '.communitymanage <action> ...',
    ownerOnly: true,
    groupOnly: false,
    adminOnly: false,
    isPrefixless: false,
    cooldown: 5,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const channelInfo = context.channelInfo || {};
        const action = args[0]?.toLowerCase();
        const HELP = '🏘️ *COMMUNITY MANAGE*\n\n'
            + '• `.communitymanage subject <jid> <new subject>`\n'
            + '• `.communitymanage desc <jid> <new description>`\n'
            + '• `.communitymanage link <group jid> <community jid>`\n'
            + '• `.communitymanage unlink <group jid> <community jid>`\n'
            + '• `.communitymanage announce|unannounce <jid>`\n'
            + '• `.communitymanage lock|unlock <jid>`\n'
            + '• `.communitymanage addmode <jid> <admin|all>`\n'
            + '• `.communitymanage approval <jid> <on|off>`\n'
            + '• `.communitymanage ephemeral <jid> <seconds>`\n'
            + '• `.communitymanage leave <jid> confirm`';
        try {
            if (!action || !args[1]) {
                return await sock.sendMessage(chatId, { text: HELP, ...channelInfo }, { quoted: message });
            }
            const jid = args[1];
            const value = args.slice(2).join(' ');
            switch (action) {
                case 'subject':
                    await sock.communityUpdateSubject(jid, value);
                    break;
                case 'desc':
                    await sock.communityUpdateDescription(jid, value);
                    break;
                case 'link':
                    await sock.communityLinkGroup(jid, args[2]);
                    break;
                case 'unlink':
                    await sock.communityUnlinkGroup(jid, args[2]);
                    break;
                case 'announce':
                case 'unannounce':
                    await sock.communitySettingUpdate(jid, action === 'announce' ? 'announcement' : 'not_announcement');
                    break;
                case 'lock':
                case 'unlock':
                    await sock.communitySettingUpdate(jid, action === 'lock' ? 'locked' : 'unlocked');
                    break;
                case 'addmode':
                    await sock.communityMemberAddMode(jid, args[2] === 'all' ? 'all_member_add' : 'admin_add');
                    break;
                case 'approval':
                    await sock.communityJoinApprovalMode(jid, args[2] === 'off' ? 'off' : 'on');
                    break;
                case 'ephemeral':
                    await sock.communityToggleEphemeral(jid, parseInt(value, 10) || 0);
                    break;
                case 'leave':
                    if (value !== 'confirm') {
                        return await sock.sendMessage(chatId, {
                            text: `⚠️ This leaves *${jid}* permanently.\nRetry with: \`.communitymanage leave ${jid} confirm\``,
                            ...channelInfo
                        }, { quoted: message });
                    }
                    await sock.communityLeave(jid);
                    break;
                default:
                    return await sock.sendMessage(chatId, { text: HELP, ...channelInfo }, { quoted: message });
            }
            await sock.sendMessage(chatId, { text: `✅ Community *${jid}*: ${action} done.`, ...channelInfo }, { quoted: message });
        }
        catch (e) {
            console.error('[COMMUNITYMANAGE] Error:', e.message);
            await sock.sendMessage(chatId, { text: `❌ Community action failed: ${communityError(e)}`, ...channelInfo }, { quoted: message });
        }
    }
};
