/**
 * postinstall: prisma generate; on Windows EPERM, remove generated client dirs once and retry.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_ROOT = path.resolve(__dirname, '..');

function runGenerate() {
  const proc = spawnSync('npx', ['prisma', 'generate'], {
    cwd: SERVER_ROOT,
    encoding: 'utf-8',
    shell: true,
    env: { ...process.env }
  });
  return { status: proc.status ?? 1, stderr: proc.stderr || '' };
}

function printLockHelp() {
  console.error(`
[Mindoney / Prisma] EPERM：无法写入/重命名引擎文件（常被占用或被杀毒锁定）。
请依次尝试：
  1) 关闭 API dev、前端 dev、其它 node 终端；必要时结束全部 Node 进程
  2) 将本仓库加入杀毒排除，或暂时关闭实时防护
  3) 在 server 目录删除旧生成目录后重新 generate：

  CMD：
    rd /s /q src\\generated\\prisma
    rd /s /q node_modules\\.prisma\\client
    npx prisma generate

  PowerShell（不要用 rd /s /q，会与 Remove-Item 冲突）：
    Remove-Item -Recurse -Force .\\src\\generated\\prisma -ErrorAction SilentlyContinue
    Remove-Item -Recurse -Force .\\node_modules\\.prisma\\client -ErrorAction SilentlyContinue
    npx prisma generate

若仍失败：删除整个 server\\node_modules 后重新 npm install。
`);
}

function rmDirsIfExist(paths) {
  let removed = false;
  let blocked = false;
  for (const dir of paths) {
    if (!fs.existsSync(dir)) continue;
    try {
      fs.rmSync(dir, { recursive: true, force: true });
      removed = true;
    } catch {
      blocked = true;
    }
  }
  return { removed, blocked };
}

process.chdir(SERVER_ROOT);

let { status, stderr } = runGenerate();

const eperm =
  status !== 0 &&
  (/EPERM/i.test(stderr) ||
    /operation not permitted/i.test(stderr) ||
    /rename/i.test(stderr));

if (eperm && process.platform === 'win32') {
  const dirs = [
    path.join(SERVER_ROOT, 'src', 'generated', 'prisma'),
    path.join(SERVER_ROOT, 'node_modules', '.prisma', 'client')
  ];
  const { removed, blocked } = rmDirsIfExist(dirs);

  if (blocked && !removed) {
    printLockHelp();
    process.exit(1);
  }

  const second = runGenerate();
  status = second.status;
  stderr = second.stderr;
}

if (status !== 0) {
  printLockHelp();
}

process.exit(status === 0 ? 0 : 1);
