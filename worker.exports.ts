import { WorkerEntrypoint } from 'cloudflare:workers';
import { UnprocessableEntityException, WorkOS } from '@workos-inc/node';
import { cachedVerdict, verifyApiKey, type ApiKeyVerdict } from './lib/api-keys';
import type { Call } from './lib/usage/domain';
import { countCall, refundCall, type CountCallResponse } from './lib/usage/usecase';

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
  async countCall({ apiKey, surface }: { apiKey: string; surface: 'rest' }): Promise<CountCallResponse> {
    const verdict = await cachedVerdict(() => caches.open('api-key-verdict'), apiKey, (value) => verifyWithWorkOS(this.env.WORKOS_API_KEY, value));
    return countCall(this.env.DB, verdict, surface);
  }

  refundCall(call: Call): Promise<void> {
    return refundCall(this.env.DB, call);
  }
}
