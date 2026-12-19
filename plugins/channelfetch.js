import { resolveChannelJid, channelError } from '../lib/channel.js';
function collectPosts(node, out = []) {
    if (!node?.content || !Array.isArray(node.content)) return out;
    for (const child of node.content) {
        if (child?.attrs?.id) {
            out.push({ id: child.attrs.id, serverId: child.attrs.server_id, ts: child.attrs.t });
        }
        else {
            collectPosts(child, out);
        }
    }
    return out;
}
export default {
    command: 'channelfetch',
    aliases: ['chfetch'],
    category: 'general',
    description: 'Fetch recent WhatsApp channel posts',
    usage: '.channelfetch <jid> [count] [live]',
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
                text: '📢 *CHANNEL FETCH*\n\nUsage: `.channelfetch <jid> [count] [live]`\n\n_Add `live` to subscribe to live updates._',
                ...channelInfo
            }, { quoted: message });
        }
        try {
            const jid = await resolveChannelJid(sock, args[0]);
            if (!jid) {
                return await sock.sendMessage(chatId, { text: `❌ No channel found for *${args[0]}*`, ...channelInfo }, { quoted: message });
            }
            const count = Math.min(parseInt(args[1], 10) || 20, 100);
            const node = await sock.newsletterFetchMessages(jid, count, 0, 0);
            const posts = collectPosts(node).slice(0, count);
            let text = `📢 *CHANNEL POSTS* (${jid})\n\n`;
            if (posts.length) {
                text += posts.map(p => `• ${p.id}${p.serverId ? ` (server: ${p.serverId})` : ''}${p.ts ? ` - ${new Date(Number(p.ts) * 1000).toLocaleString()}` : ''}`).join('\n');
            }
            else {
                text += JSON.stringify(node).slice(0, 3000);
            }
            if (args.includes('live')) {
                if (!context.isOwnerOrSudoCheck) {
                    return await sock.sendMessage(chatId, { text: '❌ Only the bot owner can subscribe to live updates.', ...channelInfo }, { quoted: message });
                }
                const sub = await sock.subscribeNewsletterUpdates(jid);
                text += `\n\n🔔 Live updates: ${sub?.duration ? `subscribed for ${sub.duration}s` : 'not available'}`;
            }
            await sock.sendMessage(chatId, { text, ...channelInfo }, { quoted: message });
        }
        catch (e) {
            console.error('[CHANNELFETCH] Error:', e.message);
            await sock.sendMessage(chatId, { text: `❌ Failed to fetch channel posts: ${channelError(e)}`, ...channelInfo }, { quoted: message });
        }
    }
};
