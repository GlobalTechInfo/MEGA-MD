import { describe, it, expect, beforeAll } from 'vitest';
import { execFileSync } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { compileAll } from '../../lib/compile.js';
import { runBin, runPy, hasPython, hasBin, HelperUnavailableError } from '../../lib/native.js';

beforeAll(async () => {
    try {
        execFileSync('g++', ['--version'], { stdio: 'ignore' });
        await compileAll();
    }
    catch {
        // no compiler: native tests skip themselves through hasBin()
    }
}, 120000);

const tmpFile = (name, content) => {
    const file = path.join(os.tmpdir(), `mega-test-${Date.now()}-${Math.random().toString(36).slice(2)}-${name}`);
    fs.writeFileSync(file, content);
    return file;
};

describe('native helper runner', () => {
    it('rejects with a friendly error when the binary is missing', async () => {
        await expect(runBin('definitely-not-compiled')).rejects.toBeInstanceOf(HelperUnavailableError);
    });
    it('rejects with a friendly error when the script is missing', async () => {
        await expect(runPy('definitely-not-a-script.py')).rejects.toBeInstanceOf(HelperUnavailableError);
    });
});

describe('hash helper', () => {
    it.skipIf(!hasBin('hash'))('matches node crypto for md5, sha1 and sha256', async () => {
        const inputs = ['', 'hello world', 'x'.repeat(1000), 'unicode ✓ test'];
        for (const text of inputs) {
            for (const algo of ['md5', 'sha1', 'sha256']) {
                const { stdout } = await runBin('hash', [algo, text]);
                const expected = crypto.createHash(algo).update(text).digest('hex');
                expect(stdout.trim()).toBe(expected);
            }
        }
    });
});

describe('encode helper', () => {
    it.skipIf(!hasBin('encode'))('roundtrips base32, base58, base85 and hex', async () => {
        for (const text of ['', 'f', 'foo', 'foobar', 'hello world 123']) {
            for (const scheme of ['base32', 'base58', 'base85', 'hex']) {
                const { stdout: encoded } = await runBin('encode', [scheme, 'encode', text]);
                const { stdout: decoded } = await runBin('encode', [scheme, 'decode', encoded.trim()]);
                expect(decoded.trimEnd()).toBe(text);
            }
        }
    });
    it.skipIf(!hasBin('encode'))('matches known vectors', async () => {
        const { stdout: b58 } = await runBin('encode', ['base58', 'encode', 'hello world']);
        expect(b58.trim()).toBe('StV1DL6CwTryKyV');
        const { stdout: hex } = await runBin('encode', ['hex', 'encode', 'abc']);
        expect(hex.trim()).toBe('616263');
    });
});

describe('diff helper', () => {
    it.skipIf(!hasBin('diff'))('reports changed lines', async () => {
        const a = tmpFile('a.txt', 'line1\nline2\nline3\n');
        const b = tmpFile('b.txt', 'line1\nline2 changed\nline3\nline4\n');
        try {
            const { stdout } = await runBin('diff', [a, b]);
            expect(stdout).toContain('-line2');
            expect(stdout).toContain('+line2 changed');
            expect(stdout).toContain('+line4');
        }
        finally {
            fs.unlinkSync(a);
            fs.unlinkSync(b);
        }
    });
});

describe('python helpers', () => {
    it.skipIf(!hasPython())('csv stats and json conversion', async () => {
        const file = tmpFile('data.csv', 'name,age\nAlice,30\nBob,25\nAlice,35\n');
        try {
            const { stdout: statsRaw } = await runPy('csvtool.py', ['stats', '--file', file]);
            const stats = JSON.parse(statsRaw.trim());
            expect(stats.rows).toBe(3);
            const age = stats.columns.find(c => c.column === 'age');
            expect(age.type).toBe('number');
            expect(age.min).toBe(25);
            expect(age.max).toBe(35);
            const { stdout: jsonRaw } = await runPy('csvtool.py', ['tojson', '--file', file]);
            const data = JSON.parse(jsonRaw.trim());
            expect(data.records).toHaveLength(3);
            expect(data.records[0]).toEqual({ name: 'Alice', age: '30' });
        }
        finally {
            fs.unlinkSync(file);
        }
    });
    it.skipIf(!hasPython())('summary and readability', async () => {
        const text = 'The cat sat on the mat. The dog ran in the park. Cats and dogs are friends. The mat was warm and soft. A park is a nice place. Friends play together every day.';
        const file = tmpFile('text.txt', text);
        try {
            const { stdout: summaryRaw } = await runPy('textsum.py', ['summary', '--file', file, '--sentences', '2']);
            const summary = JSON.parse(summaryRaw.trim());
            expect(summary.ok).toBe(true);
            expect(summary.picked).toBe(2);
            expect(summary.summary.length).toBeGreaterThan(10);
            const { stdout: readRaw } = await runPy('textsum.py', ['readability', '--file', file]);
            const readability = JSON.parse(readRaw.trim());
            expect(readability.ok).toBe(true);
            expect(readability.words).toBeGreaterThan(10);
            expect(typeof readability.ease).toBe('number');
        }
        finally {
            fs.unlinkSync(file);
        }
    });
});

describe('shell injection guard', () => {
    const walk = (dir, out = []) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            if (['node_modules', '.git', 'temp', 'data', 'test'].includes(entry.name))
                continue;
            const full = path.join(dir, entry.name);
            if (entry.isDirectory())
                walk(full, out);
            else if (entry.name.endsWith('.js'))
                out.push(full);
        }
        return out;
    };
    it('no shell exec with interpolated input in plugins or lib', () => {
        const offenders = [];
        for (const file of [...walk(path.join(process.cwd(), 'plugins')), ...walk(path.join(process.cwd(), 'lib'))]) {
            const src = fs.readFileSync(file, 'utf8');
            if (/\bexec(?:Async)?\s*\(\s*`/.test(src) || /\bexec(?:Async)?\s*\(\s*["'][^"']*["']\s*\+/.test(src))
                offenders.push(path.relative(process.cwd(), file));
        }
        expect(offenders).toEqual([]);
    });
});
