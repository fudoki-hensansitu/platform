import { WorkerEntrypoint } from 'cloudflare:workers';
import { UnprocessableEntityException, WorkOS } from '@workos-inc/node';
import { verifyApiKey, type ApiKeyVerdict } from './lib/api-keys';

export class ApiKeys extends WorkerEntrypoint<{ WORKOS_API_KEY: string }> {
  verify(key: unknown): Promise<ApiKeyVerdict> {
    const workos = new WorkOS(this.env.WORKOS_API_KEY);
    return verifyApiKey(key, (value) =>
      workos.apiKeys.createValidation({ value }).then(
        (r) => r.apiKey,
        (e) => {
          if (e instanceof UnprocessableEntityException) return null;
          throw e;
        },
      ),
    );
  }
}
