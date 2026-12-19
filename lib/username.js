import { normalizeUsername, validateUsername } from '@whiskeysockets/baileys';

export const USERNAME_RULES = {
    INVALID_CHARACTER: 'Only letters, digits, `_` and `.` are allowed',
    INVALID_LENGTH: 'Must be between 3 and 35 characters',
    INVALID_NO_LETTERS: 'Must contain at least one letter',
    INVALID_PERIODS: 'No `.` at the start or end, and no `..`',
    INVALID_WWW_PREFIX: 'Must not start with `www.`',
    INVALID_DOMAIN_SUFFIX: 'Must not end in a domain or file suffix like `.com` or `.html`',
    INVALID_WORD: 'Must not contain whatsapp, instagram, facebook or oculus'
};

const USERNAME_ERRORS = {
    40601: 'The username is taken or not allowed',
    40602: 'You changed your username too many times, try later',
    40603: 'Your account cannot change its username right now',
    42901: 'Too many key attempts from you, try later',
    42902: 'Too many key attempts for that account, try later'
};

export function checkUsername(input) {
    const username = normalizeUsername(input);
    const error = validateUsername(username);
    return { username, error, hint: error ? USERNAME_RULES[error] || error : undefined };
}

export function describeUsernameError(e) {
    const status = e.output?.statusCode;
    return USERNAME_ERRORS[status] || e.data?.error || e.message;
}
