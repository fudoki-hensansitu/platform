import { createRemoteJWKSet, errors, jwtVerify, type JWTVerifyGetKey } from 'jose';
import type { Refusal } from './verdict';

const KEY_FAILURE_CODES = new Set(['ERR_JOSE_GENERIC', 'ERR_JWKS_TIMEOUT', 'ERR_JWKS_INVALID', 'ERR_JWK_INVALID']);

let remoteKeys: JWTVerifyGetKey | undefined;
const remoteKeysOf = (issuer: string) => (remoteKeys ??= createRemoteJWKSet(new URL(`${issuer}/oauth2/jwks`)));

export async function verifyAccessToken(
  token: string,
  { issuer, audience }: { issuer: string | undefined; audience: string | undefined },
  keysOf: (issuer: string) => JWTVerifyGetKey = remoteKeysOf,
): Promise<{ kind: 'ok'; userId: string } | Refusal> {
  if (!issuer || !audience) {
    console.error('access token settings are missing');
    return { kind: 'unavailable' };
  }
  try {
    const { payload } = await jwtVerify(token, keysOf(issuer), { issuer, audience, requiredClaims: ['exp'] });
    const { sub, sub_profile: profile } = payload;
    if (!sub || (profile !== undefined && profile !== 'user')) return { kind: 'invalid' };
    return { kind: 'ok', userId: sub };
  } catch (e) {
    if (e instanceof errors.JOSEError && !KEY_FAILURE_CODES.has(e.code)) return { kind: 'invalid' };
    console.error('access token verification failed', e instanceof Error ? e.constructor.name : typeof e);
    return { kind: 'unavailable' };
  }
}
