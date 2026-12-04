import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

const candidates = [
  path.join(os.homedir(), '.local', 'bin', 'yt-dlp'),
  path.join(process.cwd(), 'lib', 'yt-dlp')
];

export default candidates.find(file =>
  fs.existsSync(file)
) || 'yt-dlp';
