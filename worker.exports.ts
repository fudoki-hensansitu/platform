import { WorkerEntrypoint } from 'cloudflare:workers';
import { UnprocessableEntityException, WorkOS } from '@workos-inc/node';
import { cachedVerdict, verifyApiKey, type ApiKeyVerdict } from './lib/api-keys';
import { countCall, refundCall, type UsageEntry, type UseResult } from './lib/usage-count';

const verifyWithWorkOS = (secret: string, key: unknown) =>
  verifyApiKey(key, (value) =>
    new WorkOS(secret).apiKeys.createValidation({ value }).then(
      (r) => r.apiKey,
      (e) => {
        if (e instanceof UnprocessableEntityException) return null;
        throw e;
      },
    ),
  );

export class ApiKeys extends WorkerEntrypoint<{ WORKOS_API_KEY: string }> {
  verify(key: unknown): Promise<ApiKeyVerdict> {
    return verifyWithWorkOS(this.env.WORKOS_API_KEY, key);
  }
}

export class Usage extends WorkerEntrypoint<{ WORKOS_API_KEY: string; DB: D1Database }> {
  async use(key: string, surface: 'rest'): Promise<UseResult> {
    const cache = await caches.open('api-key-verdict');
    const verdict = await cachedVerdict(cache, key, (value) => verifyWithWorkOS(this.env.WORKOS_API_KEY, value));
    return countCall(this.env.DB, verdict, surface);
  }

  refund(entry: UsageEntry): Promise<void> {
    return refundCall(this.env.DB, entry);
  }
}
