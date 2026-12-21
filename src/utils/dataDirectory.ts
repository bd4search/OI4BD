import path from 'node:path';
import { fileURLToPath } from 'node:url';

const override = process.env.NW_DATA_DIR?.trim();

if (override && !path.isAbsolute(override)) {
  throw new Error('NW_DATA_DIR must be an absolute path.');
}

const sourceDirectory = path.dirname(fileURLToPath(import.meta.url));

export const DATA_DIRECTORY = override
  ? path.resolve(override)
  : path.resolve(sourceDirectory, '../../data');
