import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

const candidates = [
  path.join(os.homedir(), '.local', 'bin', 'gallery-dl'),
  path.join(process.cwd(), 'lib', 'gallery-dl', 'bin', 'gallery-dl')
];

export default candidates.find(file =>
  fs.existsSync(file)
) || 'gallery-dl';
