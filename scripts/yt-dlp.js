import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import https from 'node:https';
import { execFileSync } from 'node:child_process';

const ROOT_DIR = process.cwd();

const CANDIDATES = [
  path.join(os.homedir(), '.local', 'bin', 'yt-dlp'),
  path.join(ROOT_DIR, 'lib', 'yt-dlp')
];

const URL =
  'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp';

function download(url, destination) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(destination);

    https.get(url, response => {
      if (response.statusCode >= 300 && response.statusCode < 400) {
        file.close();
        fs.unlinkSync(destination);

        if (!response.headers.location) {
          return reject(new Error('Redirect inválido'));
        }

        return resolve(download(response.headers.location, destination));
      }

      if (response.statusCode !== 200) {
        file.close();
        fs.unlinkSync(destination);
        return reject(new Error(`HTTP ${response.statusCode}`));
      }

      response.pipe(file);
      file.on('finish', () => file.close(resolve));
    }).on('error', error => {
      file.close();
      reject(error);
    });
  });
}

function validBinary(file) {
  try {
    execFileSync(file, ['--version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

async function install() {
  if (process.platform !== 'linux') {
    console.log('[yt-dlp] Plataforma no compatible.');
    return;
  }

  for (const candidate of CANDIDATES) {
    if (validBinary(candidate)) {
      console.log(`[yt-dlp] Ya disponible: ${candidate}`);
      return;
    }
  }

  for (const candidate of CANDIDATES) {
    const directory = path.dirname(candidate);
    const temp = `${candidate}.tmp`;

    try {
      fs.mkdirSync(directory, { recursive: true });

      console.log(`[yt-dlp] Instalando en ${candidate}`);

      await download(URL, temp);
      fs.chmodSync(temp, 0o755);
      fs.renameSync(temp, candidate);

      if (!validBinary(candidate)) {
        throw new Error('El ejecutable no pudo iniciarse');
      }

      console.log(`[yt-dlp] Instalación correcta: ${candidate}`);
      return;

    } catch (error) {
      if (fs.existsSync(temp)) {
        fs.unlinkSync(temp);
      }

      console.log(`[yt-dlp] No se pudo instalar en ${directory}`);
    }
  }

  console.error('[yt-dlp] No se pudo instalar en ninguna ruta');
  process.exitCode = 1;
}

install();
