// The pitch model loads its weights by relative path, so it is served as plain files.
import { cpSync } from 'node:fs';

cpSync('node_modules/@spotify/basic-pitch/model', 'public/runtime/basic-pitch', { recursive: true });
