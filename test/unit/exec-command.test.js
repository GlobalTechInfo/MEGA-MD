import { describe, it, expect } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { splitCommand, execCommand, execCommandAsync } from '../../lib/native.js';

describe('splitCommand', () => {
    it('splits plain commands', () => {
        expect(splitCommand('ffmpeg -y -i in.ogg out.ogg')).toEqual(['ffmpeg', '-y', '-i', 'in.ogg', 'out.ogg']);
    });
    it('keeps quoted arguments with spaces together', () => {
        expect(splitCommand('ffmpeg -i "/tmp/a b.ogg" -af "volume=2,aresample=48000" out.ogg'))
            .toEqual(['ffmpeg', '-i', '/tmp/a b.ogg', '-af', 'volume=2,aresample=48000', 'out.ogg']);
    });
    it('keeps shell metacharacters as literal argument text', () => {
        expect(splitCommand('echo "a; rm -rf /tmp/x" "b | c" "d && e"'))
            .toEqual(['echo', 'a; rm -rf /tmp/x', 'b | c', 'd && e']);
    });
    it('handles single quotes and empty quoted args', () => {
        expect(splitCommand("node -e 'console.log(1)' \"\"")).toEqual(['node', '-e', 'console.log(1)', '']);
    });
    it('returns an empty list for blank input', () => {
        expect(splitCommand('   ')).toEqual([]);
    });
});

describe('execCommand', () => {
    it('runs a real process with literal arguments (no shell)', async () => {
        const { stdout } = await execCommandAsync(`node -e "console.log(process.argv.slice(1).join('|'))" "a;b" "c|d" "$(x)"`);
        expect(stdout.trim()).toBe('a;b|c|d|$(x)');
    });
    it('does not interpret metacharacters as shell code', async () => {
        const marker = path.join(os.tmpdir(), `mega-exec-guard-${Date.now()}`);
        await execCommandAsync(`node -e "console.log(1)" "; touch ${marker};"`);
        expect(fs.existsSync(marker)).toBe(false);
    });
    it('reports a non-zero exit through the callback error', async () => {
        const err = await new Promise(resolve => execCommand('node -e "process.exit(3)"', resolve));
        expect(err?.code).toBe(3);
    });
});

describe('converted plugins load', () => {
    const converted = ['sticker-alt', 'igsc', 'stickertelegram', 'stickercrop', 'emojimix', 'sticker2', 'igs', 'update', 'wordcloud'];
    for (const name of converted) {
        it(`${name}.js exports a handler`, async () => {
            const plugin = (await import(`../../plugins/${name}.js`)).default;
            expect(typeof plugin.handler).toBe('function');
            expect(typeof plugin.command).toBe('string');
        });
    }
});
