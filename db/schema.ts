import { integer, primaryKey, sqliteTable, text } from 'void/schema-d1';

export const usageDaily = sqliteTable(
  'usage_daily',
  {
    organizationId: text('organization_id').notNull(),
    day: text('day').notNull(),
    surface: text('surface', { enum: ['rest', 'mcp'] }).notNull(),
    calls: integer('calls').notNull(),
  },
  (table) => [primaryKey({ columns: [table.organizationId, table.day, table.surface] })],
);

export const monthlyLimits = sqliteTable('monthly_limits', {
  organizationId: text('organization_id').primaryKey(),
  calls: integer('calls').notNull(),
});
