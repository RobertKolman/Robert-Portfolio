import {index, integer, sqliteTable, text} from 'drizzle-orm/sqlite-core';

export const inquiries = sqliteTable('inquiries', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  service: text('service').notNull(),
  budget: text('budget').notNull(),
  message: text('message').notNull(),
  consent: integer('consent', {mode: 'boolean'}).notNull(),
  createdAt: integer('created_at').notNull(),
  rateKey: text('rate_key').notNull(),
}, table => [index('inquiries_rate_time_idx').on(table.rateKey, table.createdAt)]);
