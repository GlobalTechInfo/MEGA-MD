import { resolveChannelJid, channelError } from '../lib/channel.js';
export default {
    command: 'channelmanage',
    aliases: ['chmanage'],
    category: 'owner',
    description: 'Create or manage a WhatsApp channel you own',
    usage: '.channelmanage <create|name|desc|pic|removepic|owner|demote|delete> ...',
    ownerOnly: true,
    groupOnly: false,
    adminOnly: false,
    isPrefixless: false,
    cooldown: 5,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const channelInfo = context.channelInfo || {};
        const action = args[0]?.toLowerCase();
        const HELP = '📢 *CHANNEL MANAGE*\n\n'
            + '• `.channelmanage create <name> | <description>`\n'
            + '• `.channelmanage name <jid> <new name>`\n'
            + '• `.channelmanage desc <jid> <new description>`\n'
            + '• `.channelmanage pic <jid> <image url>`\n'
            + '• `.channelmanage removepic <jid>`\n'
            + '• `.channelmanage owner <jid> <new owner jid>`\n'
            + '• `.channelmanage demote <jid> <admin jid>`\n'
            + '• `.channelmanage delete <jid> confirm`';
        try {
            if (action === 'create') {
                const text = args.slice(1).join(' ');
                const [name, description] = text.split('|').map(s => s?.trim());
                if (!name) {
                    return await sock.sendMessage(chatId, { text: HELP, ...channelInfo }, { quoted: message });
                }
                const channel = await sock.newsletterCreate(name, description || '');
                return await sock.sendMessage(chatId, {
                    text: `✅ Channel created!\n\n• Name: ${channel.name}\n• JID: ${channel.id}\n• Invite: https://whatsapp.com/channel/${channel.invite || ''}`,
                    ...channelInfo
                }, { quoted: message });
            }
            if (!action || !args[1]) {
                return await sock.sendMessage(chatId, { text: HELP, ...channelInfo }, { quoted: message });
            }
            const jid = await resolveChannelJid(sock, args[1]);
            if (!jid) {
                return await sock.sendMessage(chatId, { text: `❌ No channel found for *${args[1]}*`, ...channelInfo }, { quoted: message });
            }
            const value = args.slice(2).join(' ');
            switch (action) {
                case 'name':
                    await sock.newsletterUpdateName(jid, value);
                    break;
                case 'desc':
                    await sock.newsletterUpdateDescription(jid, value);
                    break;
                case 'pic':
                    await sock.newsletterUpdatePicture(jid, { url: value });
                    break;
                case 'removepic':
                    await sock.newsletterRemovePicture(jid);
                    break;
                case 'owner':
                    await sock.newsletterChangeOwner(jid, value);
                    break;
                case 'demote':
                    await sock.newsletterDemote(jid, value);
                    break;
                case 'delete':
                    if (value !== 'confirm') {
                        return await sock.sendMessage(chatId, { text: `⚠️ This deletes *${jid}* permanently.\nRetry with: \`.channelmanage delete ${args[1]} confirm\``, ...channelInfo }, { quoted: message });
                    }
                    await sock.newsletterDelete(jid);
                    break;
                default:
                    return await sock.sendMessage(chatId, { text: HELP, ...channelInfo }, { quoted: message });
            }
            await sock.sendMessage(chatId, { text: `✅ Channel *${jid}*: ${action} done.`, ...channelInfo }, { quoted: message });
        }
        catch (e) {
            console.error('[CHANNELMANAGE] Error:', e.message);
            await sock.sendMessage(chatId, { text: `❌ Channel action failed: ${channelError(e)}`, ...channelInfo }, { quoted: message });
        }
    }
};
