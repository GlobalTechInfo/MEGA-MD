// Shared benchmark harness. Copy lives in each repo; it runs the benchmarks
// that apply to the project it is executed in.
import fs from 'fs';
import os from 'os';
import path from 'path';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bench-'));
const now = () => performance.now();
const rate = (n, ms) => `${Math.round(n / (ms / 1000)).toLocaleString('en-US')}/s`;
console.log(`# bench ${pkg.name}@${pkg.version}`);

try {
    if (fs.existsSync('lib/lightweight_store.js')) {
        process.env.DB_URL = path.join(tmp, 'store.db');
        const { default: store } = await import('../lib/lightweight_store.js');
        const { EventEmitter } = await import('events');
        const ev = new EventEmitter();
        store.bind(ev);
        const msgs = Array.from({ length: 2000 }, (_, i) => ({
            key: { id: 'B' + i, remoteJid: `${i % 20}@s.whatsapp.net`, fromMe: false },
            message: { conversation: 'hello world '.repeat(25) },
            messageTimestamp: i
        }));
        const t0 = now();
        ev.emit('messages.upsert', { messages: msgs });
        while (!(await store.loadMessage('19@s.whatsapp.net', 'B1999')))
            await new Promise(r => setTimeout(r, 10));
        const t1 = now();
        console.log(`store save 2000 msgs (sqlite): ${(t1 - t0).toFixed(0)}ms (${rate(2000, t1 - t0)})`);
        const t2 = now();
        for (let i = 0; i < 2000; i++)
            await store.loadMessage(`${i % 20}@s.whatsapp.net`, 'B' + i);
        console.log(`store load 2000 msgs: ${(now() - t2).toFixed(0)}ms`);
        const t3 = now();
        const { default: commandHandler } = await import('../lib/commandHandler.js');
        await commandHandler.loadCommands();
        console.log(`plugin load (${commandHandler.commands.size} commands): ${(now() - t3).toFixed(0)}ms`);
    }
    if (fs.existsSync('lib/lid.js')) {
        process.env.LIDMAP_DB = path.join(tmp, 'lidmap.db');
        const lid = (await import('../lib/lid.js')).default;
        const t0 = now();
        for (let i = 0; i < 50000; i++)
            lid.learn({ lid: `${10000000000000 + i}@lid`, phoneNumber: `92300${String(i).padStart(7, '0')}` });
        const t1 = now();
        console.log(`lid learn 50k: ${(t1 - t0).toFixed(0)}ms (${rate(50000, t1 - t0)})`);
        const t2 = now();
        for (let i = 0; i < 50000; i++)
            lid.resolve(`${10000000000000 + i}@lid`);
        console.log(`lid resolve 50k: ${(now() - t2).toFixed(0)}ms`);
    }
    if (fs.existsSync('pair.js')) {
        const { spawn } = await import('child_process');
        const port = 8123;
        const child = spawn(process.execPath, ['index.js'], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
        try {
            let up = false;
            for (let i = 0; i < 50 && !up; i++) {
                try {
                    await fetch(`http://127.0.0.1:${port}/`);
                    up = true;
                }
                catch {
                    await new Promise(r => setTimeout(r, 100));
                }
            }
            for (const route of ['/', '/pair', '/qrpage']) {
                const times = [];
                for (let i = 0; i < 100; i++) {
                    const s = now();
                    await (await fetch(`http://127.0.0.1:${port}${route}`)).text();
                    times.push(now() - s);
                }
                times.sort((a, b) => a - b);
                console.log(`http ${route}: p50 ${times[50].toFixed(2)}ms p95 ${times[95].toFixed(2)}ms`);
            }
        }
        finally {
            child.kill('SIGTERM');
        }
    }
}
finally {
    fs.rmSync(tmp, { recursive: true, force: true });
}
process.exit(0);
