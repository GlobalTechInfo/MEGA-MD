export default {
    command: 'fetchusername',
    aliases: ['getusername'],
    category: 'general',
    description: 'Fetch the username of a LID',
    usage: '.fetchusername <lid jid>',
    ownerOnly: false,
    groupOnly: false,
    adminOnly: false,
    isPrefixless: false,
    cooldown: 5,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const channelInfo = context.channelInfo || {};
        let jid = args[0] || message.key.participant || message.key.remoteJid;
        if (!jid) {
            return await sock.sendMessage(chatId, {
                text: '🔍 *FETCH USERNAME*\n\nUsage: `.fetchusername <lid jid>`',
                ...channelInfo
            }, { quoted: message });
        }
        if (!jid.includes('@')) {
            jid = `${jid}@lid`;
        }
        try {
            const usernames = await sock.fetchUsernames(jid);
            if (!usernames?.length) {
                return await sock.sendMessage(chatId, {
                    text: `❌ No data returned for ${jid}`,
                    ...channelInfo
                }, { quoted: message });
            }
            const lines = usernames.map(u => `• ${u.id}: ${u.username || 'no username'}`).join('\n');
            await sock.sendMessage(chatId, {
                text: `🔍 *USERNAMES*\n\n${lines}`,
                ...channelInfo
            }, { quoted: message });
        }
        catch (e) {
            console.error('[FETCHUSERNAME] Error:', e.message);
            await sock.sendMessage(chatId, {
                text: `❌ Failed to fetch username: ${e.message}`,
                ...channelInfo
            }, { quoted: message });
        }
    }
};
