// Makes the hash for the admin desk password:
//   npm run admin:hash
// Type the password twice (nothing shows while you type). Copy the line it
// prints into Vercel as ADMIN_PASSWORD_HASH. The password itself is not
// saved anywhere; only this hash goes to the server.
import { spawnSync } from 'node:child_process';
import { hashPassword } from '../src/auth.js';

const MIN = 12;

function ask(prompt) {
  return new Promise((resolve, reject) => {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) return reject(new Error('Run this in a terminal so the password can be typed privately.'));
    stdout.write(prompt);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let value = '';
    const done = (fn) => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.off('data', onData);
      stdout.write('\n');
      fn();
    };
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\u0003') return done(() => reject(new Error('Cancelled.'))); // Ctrl+C
        if (ch === '\r' || ch === '\n') return done(() => resolve(value));
        if (ch === '\u007f' || ch === '\b') {
          if (value.length) {
            value = value.slice(0, -1);
            stdout.write('\b \b');
          }
          continue;
        }
        if (ch >= ' ') {
          value += ch;
          stdout.write('*');
        }
      }
    };
    stdin.on('data', onData);
  });
}

try {
  const first = await ask('New admin password: ');
  if (first.length < MIN) throw new Error(`Use at least ${MIN} characters.`);
  const second = await ask('Type it again:      ');
  if (first !== second) throw new Error('The two passwords did not match.');
  const hash = await hashPassword(first);
  // Copy it for you, so a long wrapped line can't get broken while selecting.
  const clip = process.platform === 'win32' ? ['clip'] : process.platform === 'darwin' ? ['pbcopy'] : ['xclip', '-selection', 'clipboard'];
  const copied = spawnSync(clip[0], clip.slice(1), { input: hash }).status === 0;
  console.log(`\nADMIN_PASSWORD_HASH${copied ? ' (already copied to your clipboard, just paste it into Vercel)' : ' (copy this whole line into Vercel)'}:\n`);
  console.log(hash);
  console.log('');
} catch (err) {
  console.error(`\n${err.message}`);
  process.exitCode = 1;
}
