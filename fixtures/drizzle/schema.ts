import { pgTable, text, timestamp, index } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  createdAt: timestamp('created_at'),
});

export const posts = pgTable(
  'posts',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    authorId: text('author_id').references(() => users.id),
  },
  (t) => ({
    authorIdx: index('posts_author_idx').on(t.authorId),
  }),
);
