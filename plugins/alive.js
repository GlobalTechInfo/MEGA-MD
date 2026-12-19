import os from 'os';
import process from 'process';
export default {
    command: 'alive',
    aliases: ['status', 'bot'],
    category: 'general',
    description: 'Check bot status and system info',
    usage: '.alive',
    isPrefixless: true,
    async handler(sock, message, args, context) {
        const { chatId, config } = context;
        try {
            let uptime = Math.floor(process.uptime());
            const days = Math.floor(uptime / 86400);
            uptime %= 86400;
            const hours = Math.floor(uptime / 3600);
            uptime %= 3600;
            const minutes = Math.floor(uptime / 60);
            const seconds = (Number(uptime) % Number(60));
            const uptimeParts = [];
            if (days)
                uptimeParts.push(`${days}d`);
            if (hours)
                uptimeParts.push(`${hours}h`);
            if (minutes)
                uptimeParts.push(`${minutes}m`);
            if (seconds || uptimeParts.length === 0)
                uptimeParts.push(`${seconds}s`);
            const uptimeText = uptimeParts.join(' ');
            const totalMem = (os.totalmem() / 1024 / 1024).toFixed(2);
            const freeMem = (os.freemem() / 1024 / 1024).toFixed(2);
            const usedMem = (Number(totalMem) - Number(freeMem)).toFixed(2);
            const cpuLoad = os.loadavg()[0].toFixed(2);
            const platform = os.platform();
            const arch = os.arch();
            const nodeVersion = process.version;
            const text = `*🤖 ${config.botName} IS ACTIVE!*\n\n` +
                `*Version:* ${config.version}\n` +
                `*Uptime:* ${uptimeText}\n` +
                `*RAM Usage:* ${usedMem} MB / ${totalMem} MB\n` +
                `*CPU Load:* ${cpuLoad}\n` +
                `*Platform:* ${platform} (${arch})\n` +
                `*Node.js:* ${nodeVersion}\n`;
            const isPrivate = /@(s\.whatsapp\.net|lid)$/.test(chatId);
            if (isPrivate) {
                await sock.sendMessage(chatId, { text }, { quoted: message });
                return;
            }
            await sock.sendMessage(chatId, {
                interactive: {
                    header: { title: `🤖 ${config.botName}` },
                    body: text,
                    footer: config.botName,
                    nativeFlow: {
                        buttons: [
                            { type: 'quick_reply', id: 'menu', text: '📋 Menu' },
                            { type: 'quick_reply', id: 'ping', text: '🏓 Ping' },
                            { type: 'quick_reply', id: 'owner', text: '👑 Owner' }
                        ]
                    }
                },
                contextInfo: {
                    forwardingScore: 999,
                    isForwarded: true,
                    forwardedNewsletterMessageInfo: {
                        newsletterJid: '120363319098372999@newsletter',
                        newsletterName: 'GlobalTechInc',
                        serverMessageId: -1
                    }
                }
            }, { quoted: message });
        }
        catch (error) {
            console.error('Error in alive command:', error);
            await sock.sendMessage(chatId, { text: '✅ Bot is alive and running!' }, { quoted: message });
        }
    }
};
