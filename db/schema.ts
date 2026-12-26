import { integer, primaryKey, sqliteTable, text } from 'void/schema-d1';

export const credits = sqliteTable(
  'credits',
  {
    organizationId: text('organization_id').notNull(),
    source: text('source').notNull(),
    grantedMicros: integer('granted_micros').notNull(),
    remainingMicros: integer('remaining_micros').notNull(),
    expiresOn: text('expires_on'),
  },
  (table) => [primaryKey({ columns: [table.organizationId, table.source] })],
);

export const usageDaily = sqliteTable(
  'usage_daily',
  {
    organizationId: text('organization_id').notNull(),
    day: text('day').notNull(),
    surface: text('surface', { enum: ['rest', 'mcp'] }).notNull(),
    calls: integer('calls').notNull(),
    amountMicros: integer('amount_micros').notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.organizationId, table.day, table.surface] })],
);
