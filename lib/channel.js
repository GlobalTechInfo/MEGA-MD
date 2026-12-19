const serverIds = new Map();
const MAX_TRACKED = 500;

export function rememberServerId(id, serverId) {
    if (!id || !serverId) return;
    serverIds.set(String(id), String(serverId));
    if (serverIds.size > MAX_TRACKED) {
        for (const k of serverIds.keys()) {
            serverIds.delete(k);
            if (serverIds.size <= MAX_TRACKED) break;
        }
    }
}

export function getServerId(id) {
    return id ? serverIds.get(String(id)) : undefined;
}

export function parseChannelTarget(input = '') {
    const raw = String(input).trim();
    const link = raw.match(/whatsapp\.com\/channel\/([A-Za-z0-9]+)/);
    if (link) return { type: 'invite', code: link[1] };
    if (raw.endsWith('@newsletter')) return { type: 'jid', jid: raw };
    if (/^\d+$/.test(raw)) return { type: 'jid', jid: `${raw}@newsletter` };
    return { type: 'invite', code: raw.replace(/^@/, '') };
}

export async function resolveChannelJid(sock, input) {
    const target = parseChannelTarget(input);
    if (target.type === 'jid') return target.jid;
    const meta = await sock.newsletterMetadata('invite', target.code);
    return meta?.id || null;
}

export function channelError(e) {
    return e.output?.payload?.message || e.data?.error || e.message;
}
