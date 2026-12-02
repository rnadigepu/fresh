// Stores the Anthropic API key in Supabase secrets for the scan function.
// The key is typed into a hidden prompt, written to a temporary git-ignored file only for the length of the
// command, then deleted. It is never printed, logged or committed.
//
// Usage (from the repo root):  node scripts/set-anthropic-key.mjs            (linked project, fresh-dev)
//                              node scripts/set-anthropic-key.mjs <project-ref>   (staging or production)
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

const key = (await askHidden('Paste your Anthropic API key (it will not show), then press Enter: ')).trim();
if (!/^sk-ant-[A-Za-z0-9_-]{20,}$/.test(key)) {
  console.log('That does not look like an Anthropic API key (they start with sk-ant-). Nothing was changed.');
  process.exit(1);
}

const tmp = join(root, 'supabase', '.env.secrets'); // matches .env.* in .gitignore
try {
  writeFileSync(tmp, `ANTHROPIC_API_KEY=${key}\n`, { mode: 0o600 });
  // Run the pinned CLI through node directly, with no shell, so paths with spaces (C:\Claude Projects\...)
  // work and nothing is re-parsed by cmd.exe.
  const cli = join(root, 'node_modules', 'supabase', 'dist', 'supabase.js');
  const args = [cli, 'secrets', 'set', '--env-file', tmp, '--yes', ...(projectRef ? [`--remote=${projectRef}`] : [])];
  const r = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) {
    console.log('Supabase did not accept the change. Nothing was stored. Details:');
    console.log((r.stderr || r.stdout || '').replace(/sk-ant-[A-Za-z0-9_-]+/g, '[hidden]').slice(0, 800));
    process.exitCode = 1;
  } else {
    console.log('Done: ANTHROPIC_API_KEY is stored in Supabase secrets. Scans now use real AI reading.');
  }
} finally {
  rmSync(tmp, { force: true });
}
