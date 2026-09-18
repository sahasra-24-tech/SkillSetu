import crypto from 'node:crypto';
export function generateHash(value) { return crypto.createHash('sha256').update(`${value}-${Date.now()}-${crypto.randomUUID()}`).digest('hex').slice(0, 16).toUpperCase(); }
