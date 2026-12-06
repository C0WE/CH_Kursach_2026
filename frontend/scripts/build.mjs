import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, lstatSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
function check(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const filename = join(directory, entry.name);
    if (entry.isDirectory()) check(filename);
    else if (/\.(js|mjs)$/.test(entry.name)) {
      const result = spawnSync(process.execPath, ['--check', filename], { stdio: 'inherit', windowsHide: true });
      if (result.status !== 0) process.exit(result.status || 1);
    }
  }
}
check(join(root, 'src'));
const output = resolve(root, 'dist');
// Remove generated output only, never source files or a linked directory.
if (dirname(output) !== root || (existsSync(output) && lstatSync(output).isSymbolicLink())) throw new Error('Unexpected build directory');
rmSync(output, { recursive: true, force: true });
mkdirSync(output);
cpSync(join(root, 'index.html'), join(output, 'index.html'));
cpSync(join(root, 'src'), join(output, 'src'), { recursive: true });
console.log('Frontend built: dist/ (plain HTML, CSS and JavaScript; no dependencies).');
