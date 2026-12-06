import { spawnSync } from 'node:child_process';
const action = process.argv[2];
for (const dir of [
  'services/auth-service',
  'services/campaign-service',
  'services/donation-service',
  'frontend',
]) {
  const args = action === 'install' ? ['install'] : ['run', action];
  const run = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', args, {
    cwd: dir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (run.status !== 0) process.exit(run.status || 1);
}
