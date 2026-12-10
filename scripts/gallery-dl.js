import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const ROOT_DIR = process.cwd();

const GLOBAL_BIN = path.join(
  os.homedir(),
  '.local',
  'bin',
  'gallery-dl'
);

const LOCAL_DIR = path.join(ROOT_DIR, 'lib', 'gallery-dl');
const LOCAL_BIN = path.join(LOCAL_DIR, 'bin', 'gallery-dl');

function validBinary(file) {
  try {
    execFileSync(file, ['--version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function run(command, args) {
  execFileSync(command, args, {
    stdio: 'inherit',
    env: {
      ...process.env,
      PIP_DISABLE_PIP_VERSION_CHECK: '1'
    }
  });
}

function installWithPipx() {
  try {
    console.log('[gallery-dl] Intentando instalar con pipx...');

    try {
      run('pipx', ['install', '--force', 'gallery-dl']);
    } catch {
      run('pipx', ['upgrade', 'gallery-dl']);
    }

    if (validBinary(GLOBAL_BIN)) {
      console.log(`[gallery-dl] Instalación correcta: ${GLOBAL_BIN}`);
      return true;
    }
  } catch {
    console.log('[gallery-dl] No se pudo instalar con pipx.');
  }

  return false;
}

function installLocally() {
  console.log('[gallery-dl] Instalando en lib/gallery-dl...');

  fs.mkdirSync(path.dirname(LOCAL_DIR), { recursive: true });

  if (!fs.existsSync(path.join(LOCAL_DIR, 'bin', 'python'))) {
    run('python3', ['-m', 'venv', LOCAL_DIR]);
  }

  const python = path.join(LOCAL_DIR, 'bin', 'python');

  run(python, [
    '-m',
    'pip',
    'install',
    '--upgrade',
    'gallery-dl'
  ]);

  if (!validBinary(LOCAL_BIN)) {
    throw new Error('El ejecutable no pudo iniciarse.');
  }

  console.log(`[gallery-dl] Instalación correcta: ${LOCAL_BIN}`);
}

async function install() {
  if (process.platform !== 'linux') {
    console.log('[gallery-dl] Plataforma no compatible.');
    return;
  }

  if (validBinary(GLOBAL_BIN)) {
    console.log(`[gallery-dl] Ya disponible: ${GLOBAL_BIN}`);
    return;
  }

  if (validBinary(LOCAL_BIN)) {
    console.log(`[gallery-dl] Ya disponible: ${LOCAL_BIN}`);
    return;
  }

  if (installWithPipx()) return;

  try {
    installLocally();
  } catch (error) {
    console.error('[gallery-dl] No se pudo instalar:', error.message);
    process.exitCode = 1;
  }
}

install();
