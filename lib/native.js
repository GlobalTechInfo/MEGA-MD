import { execFile, execFileSync } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';
import { getBin } from './compile.js';

const execFileAsync = promisify(execFile);

export class HelperUnavailableError extends Error {
    constructor(message) {
        super(message);
        this.name = 'HelperUnavailableError';
    }
}

export function hasBin(name) {
    try {
        return fs.existsSync(getBin(name));
    }
    catch (_e) {
        return false;
    }
}

let pythonAvailable = null;
export function hasPython() {
    if (pythonAvailable === null) {
        try {
            execFileSync('python3', ['--version'], { timeout: 5000, stdio: 'ignore' });
            pythonAvailable = true;
        }
        catch (_e) {
            pythonAvailable = false;
        }
    }
    return pythonAvailable;
}

export async function runBin(name, args = [], options = {}) {
    if (!hasBin(name))
        throw new HelperUnavailableError(`⚠️ Feature unavailable: native helper "${name}" is not compiled.`);
    return execFileAsync(getBin(name), args, { timeout: 30000, maxBuffer: 50 * 1024 * 1024, ...options });
}

export async function runPy(script, args = [], options = {}) {
    const scriptPath = path.join(process.cwd(), 'lib', script);
    if (!fs.existsSync(scriptPath))
        throw new HelperUnavailableError(`⚠️ Feature unavailable: ${script} is missing.`);
    if (!hasPython())
        throw new HelperUnavailableError('⚠️ Feature unavailable: Python 3 is not installed.');
    return execFileAsync('python3', [scriptPath, ...args], { timeout: 30000, maxBuffer: 50 * 1024 * 1024, ...options });
}

export const execCommand = (cmd, options, callback) => {
    if (typeof options === 'function') {
        callback = options;
        options = {};
    }
    const [program, ...argv] = splitCommand(String(cmd));
    if (!program) {
        const err = new Error('empty command');
        if (callback) return callback(err);
        throw err;
    }
    return execFile(program, argv, options || {}, callback);
};
export const execCommandAsync = (cmd, options = {}) => new Promise((resolve, reject) => {
    execCommand(cmd, options, (err, stdout, stderr) => {
        if (err) {
            err.stdout = stdout;
            err.stderr = stderr;
            reject(err);
        }
        else {
            resolve({ stdout, stderr });
        }
    });
});

/** Split a shell-style command string into argv without invoking a shell. */
export function splitCommand(cmd) {
    const tokens = [];
    let current = '';
    let started = false;
    let quote = null;
    for (const ch of String(cmd)) {
        if (quote) {
            if (ch === quote) quote = null;
            else current += ch;
        }
        else if (ch === '"' || ch === "'") {
            quote = ch;
            started = true;
        }
        else if (/\s/.test(ch)) {
            if (started) {
                tokens.push(current);
                current = '';
                started = false;
            }
        }
        else {
            current += ch;
            started = true;
        }
    }
    if (started) tokens.push(current);
    return tokens;
}

export function unavailableMessage(e) {
    return e instanceof HelperUnavailableError ? e.message : null;
}
