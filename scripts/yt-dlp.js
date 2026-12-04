import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import https from 'node:https';
import { execFileSync } from 'node:child_process';

const INSTALL_DIR = path.join(os.homedir(), '.local', 'bin');
const YT_DLP_PATH = path.join(INSTALL_DIR, 'yt-dlp');
const DOWNLOAD_URL =
  'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp';

function download(url, destination) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(destination);

    https.get(url, response => {
      if (response.statusCode >= 300 && response.statusCode < 400) {
        file.close();
        fs.unlinkSync(destination);

        if (!response.headers.location) {
          return reject(new Error('Redirección sin destino'));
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

async function install() {
  if (process.platform !== 'linux') {
    console.log('[yt-dlp] Instalación configurada para Linux.');
    return;
  }

  fs.mkdirSync(INSTALL_DIR, { recursive: true });

  const tempPath = `${YT_DLP_PATH}.tmp`;

  try {
    console.log('[yt-dlp] Instalando versión reciente');

    await download(DOWNLOAD_URL, tempPath);

    fs.chmodSync(tempPath, 0o755);
    fs.renameSync(tempPath, YT_DLP_PATH);

    execFileSync(YT_DLP_PATH, ['--version'], {
      stdio: 'ignore'
    });

    console.log(`[yt-dlp] Instalado correctamente: ${YT_DLP_PATH}`);
  } catch (error) {
    if (fs.existsSync(tempPath)) {
      fs.unlinkSync(tempPath);
    }

    console.error('[yt-dlp] Error de instalación:', error.message);
    process.exitCode = 1;
  }
}

install();
