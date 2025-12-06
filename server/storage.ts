import { 
  users, rooms, players, videos, rounds, votes,
  type User, type InsertUser, type Room, type InsertRoom, 
  type Player, type Video, type Round, type Vote 
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, data: Partial<User>): Promise<User | undefined>;
  
  getRoom(id: string): Promise<Room | undefined>;
  getRoomByCode(code: string): Promise<Room | undefined>;
  createRoom(hostId: string, room: InsertRoom): Promise<Room>;
  updateRoom(id: string, data: Partial<Room>): Promise<Room | undefined>;
  deleteRoom(id: string): Promise<void>;
  getActiveRooms(): Promise<Room[]>;
  
  getPlayersInRoom(roomId: string): Promise<(Player & { user: User })[]>;
  getPlayer(id: string): Promise<Player | undefined>;
  getPlayerByUserAndRoom(userId: string, roomId: string): Promise<Player | undefined>;
  addPlayerToRoom(roomId: string, userId: string): Promise<Player>;
  removePlayerFromRoom(playerId: string): Promise<void>;
  updatePlayer(id: string, data: Partial<Player>): Promise<Player | undefined>;
  
  getVideosByUser(userId: string): Promise<Video[]>;
  createVideo(userId: string, video: { url: string; thumbnailUrl?: string; title?: string; creatorName?: string; source?: string }): Promise<Video>;
  
  getRoundsForRoom(roomId: string): Promise<Round[]>;
  createRound(roomId: string, roundNumber: number, videoId?: string, correctPlayerId?: string): Promise<Round>;
  updateRound(id: string, data: Partial<Round>): Promise<Round | undefined>;
  
  createVote(roundId: string, voterId: string, votedForId: string, isCorrect: boolean): Promise<Vote>;
  getVotesForRound(roundId: string): Promise<Vote[]>;
}

function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: string, data: Partial<User>): Promise<User | undefined> {
    const [user] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return user || undefined;
  }

  async getRoom(id: string): Promise<Room | undefined> {
    const [room] = await db.select().from(rooms).where(eq(rooms.id, id));
    return room || undefined;
  }

  async getRoomByCode(code: string): Promise<Room | undefined> {
    const [room] = await db.select().from(rooms).where(eq(rooms.code, code.toUpperCase()));
    return room || undefined;
  }

  async createRoom(hostId: string, roomData: InsertRoom): Promise<Room> {
    let code = generateRoomCode();
    let attempts = 0;
    while (await this.getRoomByCode(code) && attempts < 10) {
      code = generateRoomCode();
      attempts++;
    }
    
    const [room] = await db.insert(rooms).values({
      ...roomData,
      hostId,
      code,
    }).returning();
    
    await this.addPlayerToRoom(room.id, hostId);
    
    return room;
  }

  async updateRoom(id: string, data: Partial<Room>): Promise<Room | undefined> {
    const [room] = await db.update(rooms).set(data).where(eq(rooms.id, id)).returning();
    return room || undefined;
  }

  async deleteRoom(id: string): Promise<void> {
    await db.delete(rooms).where(eq(rooms.id, id));
  }

  async getActiveRooms(): Promise<Room[]> {
    return db.select().from(rooms).where(eq(rooms.status, "lobby")).orderBy(desc(rooms.createdAt));
  }

  async getPlayersInRoom(roomId: string): Promise<(Player & { user: User })[]> {
    const result = await db
      .select()
      .from(players)
      .innerJoin(users, eq(players.userId, users.id))
      .where(eq(players.roomId, roomId));
    
    return result.map(r => ({ ...r.players, user: r.users }));
  }

  async getPlayer(id: string): Promise<Player | undefined> {
    const [player] = await db.select().from(players).where(eq(players.id, id));
    return player || undefined;
  }

  async getPlayerByUserAndRoom(userId: string, roomId: string): Promise<Player | undefined> {
    const [player] = await db
      .select()
      .from(players)
      .where(and(eq(players.userId, userId), eq(players.roomId, roomId)));
    return player || undefined;
  }

  async addPlayerToRoom(roomId: string, userId: string): Promise<Player> {
    const existing = await this.getPlayerByUserAndRoom(userId, roomId);
    if (existing) return existing;
    
    const [player] = await db.insert(players).values({ roomId, userId }).returning();
    return player;
  }

  async removePlayerFromRoom(playerId: string): Promise<void> {
    await db.delete(players).where(eq(players.id, playerId));
  }

  async updatePlayer(id: string, data: Partial<Player>): Promise<Player | undefined> {
    const [player] = await db.update(players).set(data).where(eq(players.id, id)).returning();
    return player || undefined;
  }

  async getVideosByUser(userId: string): Promise<Video[]> {
    return db.select().from(videos).where(eq(videos.userId, userId)).orderBy(desc(videos.createdAt));
  }

  async createVideo(userId: string, video: { url: string; thumbnailUrl?: string; title?: string; creatorName?: string; source?: string }): Promise<Video> {
    const [created] = await db.insert(videos).values({ ...video, userId }).returning();
    return created;
  }

  async getRoundsForRoom(roomId: string): Promise<Round[]> {
    return db.select().from(rounds).where(eq(rounds.roomId, roomId)).orderBy(rounds.roundNumber);
  }

  async createRound(roomId: string, roundNumber: number, videoId?: string, correctPlayerId?: string): Promise<Round> {
    const [round] = await db.insert(rounds).values({
      roomId,
      roundNumber,
      videoId: videoId || null,
      correctPlayerId: correctPlayerId || null,
    }).returning();
    return round;
  }

  async updateRound(id: string, data: Partial<Round>): Promise<Round | undefined> {
    const [round] = await db.update(rounds).set(data).where(eq(rounds.id, id)).returning();
    return round || undefined;
  }

  async createVote(roundId: string, voterId: string, votedForId: string, isCorrect: boolean): Promise<Vote> {
    const [vote] = await db.insert(votes).values({ roundId, voterId, votedForId, isCorrect }).returning();
    return vote;
  }

  async getVotesForRound(roundId: string): Promise<Vote[]> {
    return db.select().from(votes).where(eq(votes.roundId, roundId));
  }
}

export const storage = new DatabaseStorage();
