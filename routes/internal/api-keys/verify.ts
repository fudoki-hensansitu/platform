import { UnprocessableEntityException } from '@workos-inc/node';
import { defineHandler } from 'void';
import { env } from 'void/env';
import { guardInternal, verifyApiKey } from '../../../lib/internal';
import { workos } from '../../../lib/workos';

const validate = (value: string) =>
  workos()
    .apiKeys.createValidation({ value })
    .then(
      (r) => r.apiKey,
      (e) => {
        if (e instanceof UnprocessableEntityException) return null;
        throw e;
      },
    );

export const POST = defineHandler(async (c) => (await guardInternal(c.req.raw, env.PLATFORM_INTERNAL_SECRET)) ?? verifyApiKey(c.req.raw, validate));
