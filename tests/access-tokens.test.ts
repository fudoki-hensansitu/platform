import { beforeAll, describe, expect, it, spyOn } from 'bun:test';
import { createRemoteJWKSet, customFetch, exportJWK, generateKeyPair, SignJWT, type CryptoKey, type JWK } from 'jose';
import { verifyAccessToken } from '../lib/access-tokens';

const issuer = 'https://auth.example';
const audience = 'https://api.example/mcp';
const settings = { issuer, audience };

let key: CryptoKey;
let otherKey: CryptoKey;
let jwk: JWK;

beforeAll(async () => {
  const pair = await generateKeyPair('RS256');
  key = pair.privateKey;
  jwk = { ...(await exportJWK(pair.publicKey)), kid: 'key_1', alg: 'RS256', use: 'sig' };
  otherKey = (await generateKeyPair('RS256')).privateKey;
});

const inMinutes = (minutes: number) => Math.floor(Date.now() / 1000) + minutes * 60;
const sign = (claims: Record<string, unknown> = {}, signer = key) =>
  new SignJWT({ iss: issuer, aud: audience, sub: 'user_1', exp: inMinutes(5), ...claims }).setProtectedHeader({ alg: 'RS256', kid: 'key_1' }).sign(signer);

const keysFrom = (respond: () => Response | Promise<Response>) => (from: string) =>
  createRemoteJWKSet(new URL(`${from}/oauth2/jwks`), { [customFetch]: async () => respond() });
const published = keysFrom(() => Response.json({ keys: [jwk] }));

describe('verifyAccessToken', () => {
  it('returns the user of a token issued for this server', async () => {
    expect(await verifyAccessToken(await sign(), settings, published)).toEqual({ kind: 'ok', userId: 'user_1' });
    expect(await verifyAccessToken(await sign({ sub_profile: 'user', org_id: 'org_other' }), settings, published)).toEqual({ kind: 'ok', userId: 'user_1' });
  });

  it.each<[string, () => Promise<string>]>([
    ['from another issuer', () => sign({ iss: 'https://evil.example' })],
    ['for another audience', () => sign({ aud: 'client_1' })],
    ['without an audience', () => sign({ aud: undefined })],
    ['past its expiry', () => sign({ exp: inMinutes(-1) })],
    ['without an expiry', () => sign({ exp: undefined })],
    ['signed by another key', () => sign({}, otherKey)],
    ['issued to an agent', () => sign({ sub_profile: 'ai_agent' })],
    ['without a user', () => sign({ sub: undefined })],
    ['that is not a JWT', async () => 'sk_1'],
    ['that is empty', async () => ''],
  ])('rejects a token %s', async (_name, token) => {
    expect(await verifyAccessToken(await token(), settings, published)).toEqual({ kind: 'invalid' });
  });

  it.each<[string, Partial<typeof settings>, ReturnType<typeof keysFrom>]>([
    ['the issuer is not set', { audience }, published],
    ['the audience is not set', { issuer }, published],
    ['the keys cannot be reached', settings, keysFrom(() => Promise.reject(new TypeError('fetch failed')))],
    ['the keys answer with an error', settings, keysFrom(() => new Response(null, { status: 500 }))],
    ['the keys are malformed', settings, keysFrom(() => Response.json({}))],
  ])('reports unavailable when %s, without logging the token', async (_name, { issuer, audience }, keysOf) => {
    const token = await sign();
    const spy = spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(await verifyAccessToken(token, { issuer, audience }, keysOf)).toEqual({ kind: 'unavailable' });
      expect(spy).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(spy.mock.calls)).not.toContain(token);
    } finally {
      spy.mockRestore();
    }
  });
});
