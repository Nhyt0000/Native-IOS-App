import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  displayName: text("display_name").notNull(),
  avatarIndex: integer("avatar_index").notNull().default(0),
  tiktokConnected: boolean("tiktok_connected").notNull().default(false),
  tiktokUsername: text("tiktok_username"),
  tiktokAvatarUrl: text("tiktok_avatar_url"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const usersRelations = relations(users, ({ many }) => ({
  hostedRooms: many(rooms, { relationName: "host" }),
  players: many(players),
}));

export const rooms = pgTable("rooms", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  code: varchar("code", { length: 6 }).notNull().unique(),
  name: text("name").notNull(),
  hostId: varchar("host_id").notNull().references(() => users.id),
  gameMode: text("game_mode").notNull().default("user_videos"),
  maxPlayers: integer("max_players").notNull().default(8),
  roundCount: integer("round_count").notNull().default(5),
  timeLimit: integer("time_limit").notNull().default(30),
  isPrivate: boolean("is_private").notNull().default(true),
  status: text("status").notNull().default("lobby"),
  currentRound: integer("current_round").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const roomsRelations = relations(rooms, ({ one, many }) => ({
  host: one(users, {
    fields: [rooms.hostId],
    references: [users.id],
    relationName: "host",
  }),
  players: many(players),
  rounds: many(rounds),
}));

export const players = pgTable("players", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  roomId: varchar("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id),
  score: integer("score").notNull().default(0),
  isReady: boolean("is_ready").notNull().default(false),
  joinedAt: timestamp("joined_at").notNull().defaultNow(),
});

export const playersRelations = relations(players, ({ one, many }) => ({
  room: one(rooms, {
    fields: [players.roomId],
    references: [rooms.id],
  }),
  user: one(users, {
    fields: [players.userId],
    references: [users.id],
  }),
  votes: many(votes),
}));

export const videos = pgTable("videos", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  url: text("url").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  title: text("title"),
  creatorName: text("creator_name"),
  source: text("source").notNull().default("upload"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const videosRelations = relations(videos, ({ one, many }) => ({
  user: one(users, {
    fields: [videos.userId],
    references: [users.id],
  }),
  rounds: many(rounds),
}));

export const rounds = pgTable("rounds", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  roomId: varchar("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
  roundNumber: integer("round_number").notNull(),
  videoId: varchar("video_id").references(() => videos.id),
  questionType: text("question_type").notNull().default("who_liked"),
  correctPlayerId: varchar("correct_player_id").references(() => players.id),
  status: text("status").notNull().default("pending"),
  startedAt: timestamp("started_at"),
  endedAt: timestamp("ended_at"),
});

export const roundsRelations = relations(rounds, ({ one, many }) => ({
  room: one(rooms, {
    fields: [rounds.roomId],
    references: [rooms.id],
  }),
  video: one(videos, {
    fields: [rounds.videoId],
    references: [videos.id],
  }),
  correctPlayer: one(players, {
    fields: [rounds.correctPlayerId],
    references: [players.id],
  }),
  votes: many(votes),
}));

export const votes = pgTable("votes", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  roundId: varchar("round_id").notNull().references(() => rounds.id, { onDelete: "cascade" }),
  voterId: varchar("voter_id").notNull().references(() => players.id),
  votedForId: varchar("voted_for_id").notNull().references(() => players.id),
  isCorrect: boolean("is_correct").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const votesRelations = relations(votes, ({ one }) => ({
  round: one(rounds, {
    fields: [votes.roundId],
    references: [rounds.id],
  }),
  voter: one(players, {
    fields: [votes.voterId],
    references: [players.id],
    relationName: "voter",
  }),
  votedFor: one(players, {
    fields: [votes.votedForId],
    references: [players.id],
    relationName: "votedFor",
  }),
}));

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  displayName: true,
  avatarIndex: true,
});

export const insertRoomSchema = createInsertSchema(rooms).pick({
  name: true,
  gameMode: true,
  maxPlayers: true,
  roundCount: true,
  timeLimit: true,
  isPrivate: true,
});

export const insertVideoSchema = createInsertSchema(videos).pick({
  url: true,
  thumbnailUrl: true,
  title: true,
  creatorName: true,
  source: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertRoom = z.infer<typeof insertRoomSchema>;
export type Room = typeof rooms.$inferSelect;
export type Player = typeof players.$inferSelect;
export type Video = typeof videos.$inferSelect;
export type Round = typeof rounds.$inferSelect;
export type Vote = typeof votes.$inferSelect;
