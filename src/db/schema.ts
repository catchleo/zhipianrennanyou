import {
  pgTable,
  serial,
  text,
  varchar,
  timestamp,
  boolean,
  uuid,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  username: varchar('username', { length: 50 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const characters = pgTable('characters', {
  id: varchar('id', { length: 50 }).primaryKey(),
  name: varchar('name', { length: 50 }).notNull(),
  tagline: text('tagline').notNull(),
  tags: text('tags').array().notNull(),
  avatar: varchar('avatar', { length: 100 }).notNull(),
  speaker: varchar('speaker', { length: 100 }).notNull(),
  appearance: text('appearance').notNull(),
  systemPrompt: text('systemPrompt').notNull(),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const conversations = pgTable('conversations', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: serial('user_id')
    .notNull()
    .references(() => users.id),
  characterId: varchar('character_id', { length: 50 })
    .notNull()
    .references(() => characters.id),
  title: varchar('title', { length: 200 }).default('新对话'),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  conversationId: uuid('conversation_id')
    .notNull()
    .references(() => conversations.id),
  role: varchar('role', { length: 20 }).notNull(),
  content: text('content').notNull(),
  messageType: varchar('message_type', { length: 20 }).default('text'),
  imageUrl: text('image_url'),
  audioUrl: text('audio_url'),
  createdAt: timestamp('created_at').defaultNow(),
});