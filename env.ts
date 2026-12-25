import { defineEnv, string } from 'void/env';

export default defineEnv({
  WORKOS_API_KEY: string(),
  WORKOS_CLIENT_ID: string(),
  WORKOS_COOKIE_PASSWORD: string(),
  WORKOS_AUTHKIT_ISSUER: string().optional(),
  MCP_RESOURCE: string().optional(),
});
