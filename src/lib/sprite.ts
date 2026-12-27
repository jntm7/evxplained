import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

let built: string | undefined;

export function spriteUrl() {
  if (built) return built;
  const url = `/sprite.svg?v=${createHash('sha256').update(readFileSync('public/sprite.svg')).digest('hex').slice(0, 8)}`;
  if (import.meta.env.PROD) built = url;
  return url;
}
