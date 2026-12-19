import { downloadMediaMessage } from '@whiskeysockets/baileys';
import { runPy } from '../lib/native.js';
import path from 'path';
import fs from 'fs';
const ACTIONS = ['tojson', 'totable', 'stats'];
export default {
    command: 'csv',
    aliases: ['csvtool', 'csvtojson', 'csvjson'],
    category: 'tools',
    description: 'CSV to JSON or table, or column statistics',
    usage: '.csv <tojson|totable|stats> <csv text or reply to a .csv file>',
    ownerOnly: false,
    groupOnly: false,
    adminOnly: false,
    isPrefixless: false,
    cooldown: 5,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const channelInfo = context.channelInfo || {};
        const action = ACTIONS.includes(args[0]?.toLowerCase()) ? args[0].toLowerCase() : 'tojson';
        if (ACTIONS.includes(args[0]?.toLowerCase()))
            args = args.slice(1);
        const quoted = message.message?.extendedTextMessage?.contextInfo?.quotedMessage || null;
        const quotedText = quoted?.conversation || quoted?.extendedTextMessage?.text || '';
        const text = args.join(' ') || quotedText;
        if (!quoted?.documentMessage && !text) {
            return await sock.sendMessage(chatId, {
                text: '📊 *CSV TOOLS*\n\nUsage:\n• `.csv tojson a,b\\n1,2`\n• `.csv stats` (reply to a .csv file/text)\n• `.csv totable`\n\n_Actions: tojson (default), totable, stats_',
                ...channelInfo
            }, { quoted: message });
        }
        const tempDir = path.join(process.cwd(), 'temp');
        fs.mkdirSync(tempDir, { recursive: true });
        const tmpFile = path.join(tempDir, `csv_${Date.now()}.csv`);
        try {
            if (quoted?.documentMessage) {
                const buf = await downloadMediaMessage({ message: { documentMessage: quoted.documentMessage } }, 'buffer', {});
                fs.writeFileSync(tmpFile, buf);
            }
            else {
                fs.writeFileSync(tmpFile, text.replace(/\\n/g, '\n'));
            }
            const { stdout } = await runPy('csvtool.py', [action, '--file', tmpFile], { timeout: 30000 });
            const data = JSON.parse(stdout.trim());
            if (data.error) {
                return await sock.sendMessage(chatId, { text: `❌ ${data.error}`, ...channelInfo }, { quoted: message });
            }
            let reply;
            if (action === 'totable') {
                reply = `📊 *CSV TABLE* (${data.rows} rows)\n\n${data.table}`;
            }
            else if (action === 'stats') {
                const columns = data.columns.map(c => {
                    const extra = c.type === 'number'
                        ? `\n  min: ${c.min} | max: ${c.max} | avg: ${c.avg}`
                        : c.example ? `\n  example: ${c.example}` : '';
                    return `• *${c.column}* (${c.type})\n  filled: ${c.nonEmpty} | unique: ${c.unique}${extra}`;
                }).join('\n');
                reply = `📊 *CSV STATS*\n\nRows: ${data.rows}\n\n${columns}`;
            }
            else {
                const shown = data.records.slice(0, 50);
                const omitted = data.records.length > shown.length ? `\n_(${data.records.length - shown.length} more rows omitted)_` : '';
                reply = `📊 *CSV → JSON*\n\n\`\`\`\n${JSON.stringify({ headers: data.headers, rows: shown }, null, 2)}\n\`\`\`${omitted}`;
            }
            await sock.sendMessage(chatId, { text: reply, ...channelInfo }, { quoted: message });
        }
        catch (error) {
            console.error('[CSV] Error:', error.message);
            await sock.sendMessage(chatId, { text: `❌ CSV processing failed: ${error.message}`, ...channelInfo }, { quoted: message });
        }
        finally {
            try {
                fs.unlinkSync(tmpFile);
            }
            catch { }
        }
    }
};
