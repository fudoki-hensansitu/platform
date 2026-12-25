import { NotFoundException, type WorkOS } from '@workos-inc/node';
import type { OrganizationVerdict } from './verdict';

type Client = Pick<WorkOS, 'organizations' | 'userManagement'>;

export const nullIfNotFound = (e: unknown) => {
  if (e instanceof NotFoundException) return null;
  throw e;
};

export const personalOrganization = (client: Client, userId: string) => client.organizations.getOrganizationByExternalId(userId).catch(nullIfNotFound);

export async function ensurePersonalOrganization(client: Client, user: { id: string; email: string }): Promise<string> {
  const organization =
    (await personalOrganization(client, user.id)) ??
    (await client.organizations.createOrganization({ name: user.email, externalId: user.id }).catch(async (e) => {
      const createdMeanwhile = await personalOrganization(client, user.id);
      if (!createdMeanwhile) throw e;
      return createdMeanwhile;
    }));
  const membership = { userId: user.id, organizationId: organization.id };
  const isMember = async () => (await client.userManagement.listOrganizationMemberships(membership)).data.length > 0;
  if (!(await isMember())) {
    await client.userManagement.createOrganizationMembership(membership).catch(async (e) => {
      if (!(await isMember())) throw e;
    });
  }
  return organization.id;
}

export async function resolveOrganization(client: Client, userId: string): Promise<OrganizationVerdict> {
  try {
    const organization = await personalOrganization(client, userId);
    if (organization) return { kind: 'ok', organizationId: organization.id };
    const user = await client.userManagement.getUser(userId).catch(nullIfNotFound);
    if (!user) return { kind: 'invalid' };
    return { kind: 'ok', organizationId: await ensurePersonalOrganization(client, user) };
  } catch (e) {
    console.error('organization lookup failed', e instanceof Error ? e.constructor.name : typeof e);
    return { kind: 'unavailable' };
  }
}
