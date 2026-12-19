export function inviteCode(input = '') {
    return String(input).trim().replace(/^https?:\/\/chat\.whatsapp\.com\//i, '');
}

export function extractParticipants(message, args = []) {
    const contextInfo = message.message?.extendedTextMessage?.contextInfo
        || message.message?.imageMessage?.contextInfo
        || message.msg?.contextInfo;
    const mentioned = contextInfo?.mentionedJid || [];
    if (mentioned.length) return mentioned;
    if (contextInfo?.participant) return [contextInfo.participant];
    return args
        .map(a => String(a).trim())
        .filter(a => /@(s\.whatsapp\.net|lid)$/.test(a) || /^\d{5,}$/.test(a.replace(/[^0-9]/g, '')))
        .map(a => a.includes('@') ? a : `${a.replace(/[^0-9]/g, '')}@s.whatsapp.net`);
}

export function communityError(e) {
    return e.output?.payload?.message || e.data?.error || e.message;
}
