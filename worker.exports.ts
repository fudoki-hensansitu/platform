import { WorkerEntrypoint } from 'cloudflare:workers';
import { UnprocessableEntityException, WorkOS } from '@workos-inc/node';
import { verifyAccessToken } from './lib/access-tokens';
import { verifyApiKey, type ApiKeyVerdict } from './lib/api-keys';
import { resolveOrganization } from './lib/organizations';
import { priceClassOf, withTaken, withCalls, type CallsRefund, type CallsRequest, type CallsResponse } from './lib/usage/calls-contract';
import type { Surface } from './lib/usage/domain';
import { countCall, identify, refundCall, type Caller } from './lib/usage/usecase';
import { cachedVerdict, type OrganizationVerdict } from './lib/verdict';

type UsageEnv = { WORKOS_API_KEY: string; WORKOS_AUTHKIT_ISSUER?: string; MCP_RESOURCE?: string; DB: D1Database };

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

const organizationOfApiKey = (env: UsageEnv, apiKey: string): Promise<OrganizationVerdict> =>
  cachedVerdict(() => caches.open('api-key-verdict'), apiKey, (value) => verifyWithWorkOS(env.WORKOS_API_KEY, value));

async function organizationOfAccessToken(env: UsageEnv, accessToken: string): Promise<OrganizationVerdict> {
  const verdict = await verifyAccessToken(accessToken, { issuer: env.WORKOS_AUTHKIT_ISSUER, audience: env.MCP_RESOURCE });
  if (verdict.kind !== 'ok') return verdict;
  return cachedVerdict(() => caches.open('user-organization'), verdict.userId, (userId) => resolveOrganization(new WorkOS(env.WORKOS_API_KEY), userId));
}

export class ApiKeys extends WorkerEntrypoint<{ WORKOS_API_KEY: string }> {
  verify(key: unknown): Promise<ApiKeyVerdict> {
    return verifyWithWorkOS(this.env.WORKOS_API_KEY, key);
  }
}

export class Usage extends WorkerEntrypoint<UsageEnv> {
  async countCall(request: ({ apiKey: string } | { accessToken: string }) & { surface: Surface } & CallsRequest): Promise<CallsResponse> {
    const verdict = 'accessToken' in request ? await organizationOfAccessToken(this.env, request.accessToken) : await organizationOfApiKey(this.env, request.apiKey);
    return withCalls(await countCall(this.env.DB, verdict, { surface: request.surface, priceClass: priceClassOf(request) }));
  }

  async verifyAccessToken({ accessToken }: { accessToken: string }): Promise<Caller> {
    return identify(await organizationOfAccessToken(this.env, accessToken));
  }

  refundCall(call: CallsRefund): Promise<void> {
    return refundCall(this.env.DB, withTaken(call));
  }
}
