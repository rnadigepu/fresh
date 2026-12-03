// Stores the Pexels API key in Supabase secrets for recipe photos (owner decision 2026-12-03).
// Same approach as set-anthropic-key.mjs: typed into a hidden prompt, written to a temporary git-ignored file only
// for the length of the command, then deleted. Never printed, logged or committed.
//
// Usage (from the repo root):  node scripts/set-pexels-key.mjs                 (linked project, fresh-dev)
//                              node scripts/set-pexels-key.mjs <project-ref>   (staging or production)
import { spawnSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const projectRef = process.argv[2];

function askHidden(question) {
  return new Promise((resolve, reject) => {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) return reject(new Error('Run this in a terminal, so the key can be typed hidden.'));
    stdout.write(question);
    let value = '';
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off('data', onData);
          stdout.write('\n');
          return resolve(value);
        }
        if (ch === '\u0003') {
          stdin.setRawMode(false);
          stdout.write('\nCancelled. Nothing was changed.\n');
          process.exit(1);
        }
        if (ch === '\u007f' || ch === '\b') value = value.slice(0, -1);
        else value += ch;
      }
    };
    stdin.on('data', onData);
  });
}

const key = (await askHidden('Paste your Pexels API key (it will not show), then press Enter: ')).trim();
if (!/^[A-Za-z0-9]{40,80}$/.test(key)) {
  console.log('That does not look like a Pexels API key (letters and numbers, about 56 long). Nothing was changed.');
  process.exit(1);
}

const tmp = join(root, 'supabase', '.env.secrets'); // matches .env.* in .gitignore
try {
  writeFileSync(tmp, `PEXELS_API_KEY=${key}\n`, { mode: 0o600 });
  const cli = join(root, 'node_modules', 'supabase', 'dist', 'supabase.js');
  const args = [cli, 'secrets', 'set', '--env-file', tmp, '--yes', ...(projectRef ? [`--remote=${projectRef}`] : [])];
  const r = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) {
    console.log('Supabase did not accept the change. Nothing was stored. Details:');
    console.log((r.stderr || r.stdout || '').split(key).join('[hidden]').slice(0, 800));
    process.exitCode = 1;
  } else {
    console.log('Done: PEXELS_API_KEY is stored in Supabase secrets. New recipe ideas now get photos.');
  }
} finally {
  rmSync(tmp, { force: true });
}
