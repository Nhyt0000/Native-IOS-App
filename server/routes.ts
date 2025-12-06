import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import { Server as SocketIOServer } from "socket.io";
import { storage } from "./storage";
import { insertUserSchema, insertRoomSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.REPLIT_DEV_DOMAIN 
        ? `https://${process.env.REPLIT_DEV_DOMAIN}` 
        : "*",
      methods: ["GET", "POST"],
    },
  });

  const roomSockets = new Map<string, Set<string>>();

  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);

    socket.on("join-room", async (data: { roomCode: string; userId: string }) => {
      const room = await storage.getRoomByCode(data.roomCode);
      if (!room) {
        socket.emit("error", { message: "Room not found" });
        return;
      }

      socket.join(room.id);
      
      if (!roomSockets.has(room.id)) {
        roomSockets.set(room.id, new Set());
      }
      roomSockets.get(room.id)?.add(socket.id);

      const players = await storage.getPlayersInRoom(room.id);
      io.to(room.id).emit("players-updated", { players });
    });

    socket.on("player-ready", async (data: { playerId: string; isReady: boolean }) => {
      const player = await storage.getPlayer(data.playerId);
      if (!player) return;

      await storage.updatePlayer(data.playerId, { isReady: data.isReady });
      const players = await storage.getPlayersInRoom(player.roomId);
      io.to(player.roomId).emit("players-updated", { players });
    });

    socket.on("start-game", async (data: { roomId: string }) => {
      const room = await storage.getRoom(data.roomId);
      if (!room) return;

      await storage.updateRoom(data.roomId, { status: "playing", currentRound: 1 });
      io.to(room.id).emit("game-started", { room });
    });

    socket.on("submit-vote", async (data: { roundId: string; voterId: string; votedForId: string }) => {
      const round = await storage.updateRound(data.roundId, {});
      if (!round) return;

      const isCorrect = data.votedForId === round.correctPlayerId;
      await storage.createVote(data.roundId, data.voterId, data.votedForId, isCorrect);

      if (isCorrect) {
        const voter = await storage.getPlayer(data.voterId);
        if (voter) {
          await storage.updatePlayer(data.voterId, { score: voter.score + 100 });
        }
      }

      const votes = await storage.getVotesForRound(data.roundId);
      const players = await storage.getPlayersInRoom(round.roomId);
      
      if (votes.length >= players.length) {
        io.to(round.roomId).emit("round-complete", { roundId: data.roundId, votes });
      }
    });

    socket.on("next-round", async (data: { roomId: string }) => {
      const room = await storage.getRoom(data.roomId);
      if (!room) return;

      const nextRound = room.currentRound + 1;
      if (nextRound > room.roundCount) {
        await storage.updateRoom(data.roomId, { status: "finished" });
        const players = await storage.getPlayersInRoom(data.roomId);
        io.to(room.id).emit("game-finished", { players });
      } else {
        await storage.updateRoom(data.roomId, { currentRound: nextRound });
        io.to(room.id).emit("next-round-started", { roundNumber: nextRound });
      }
    });

    socket.on("leave-room", async (data: { playerId: string }) => {
      const player = await storage.getPlayer(data.playerId);
      if (!player) return;

      await storage.removePlayerFromRoom(data.playerId);
      socket.leave(player.roomId);
      
      const players = await storage.getPlayersInRoom(player.roomId);
      io.to(player.roomId).emit("players-updated", { players });
    });

    socket.on("disconnect", () => {
      console.log("Client disconnected:", socket.id);
      roomSockets.forEach((sockets, roomId) => {
        if (sockets.has(socket.id)) {
          sockets.delete(socket.id);
          if (sockets.size === 0) {
            roomSockets.delete(roomId);
          }
        }
      });
    });
  });

  app.post("/api/users", async (req: Request, res: Response) => {
    try {
      const parsed = insertUserSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.message });
      }

      const existing = await storage.getUserByUsername(parsed.data.username);
      if (existing) {
        return res.json(existing);
      }

      const user = await storage.createUser(parsed.data);
      res.status(201).json(user);
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ error: "Failed to create user" });
    }
  });

  app.get("/api/users/:id", async (req: Request, res: Response) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error getting user:", error);
      res.status(500).json({ error: "Failed to get user" });
    }
  });

  app.patch("/api/users/:id", async (req: Request, res: Response) => {
    try {
      const user = await storage.updateUser(req.params.id, req.body);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ error: "Failed to update user" });
    }
  });

  app.post("/api/rooms", async (req: Request, res: Response) => {
    try {
      const { hostId, ...roomData } = req.body;
      const parsed = insertRoomSchema.safeParse(roomData);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.message });
      }

      const room = await storage.createRoom(hostId, parsed.data);
      res.status(201).json(room);
    } catch (error) {
      console.error("Error creating room:", error);
      res.status(500).json({ error: "Failed to create room" });
    }
  });

  app.get("/api/rooms/code/:code", async (req: Request, res: Response) => {
    try {
      const room = await storage.getRoomByCode(req.params.code);
      if (!room) {
        return res.status(404).json({ error: "Room not found" });
      }
      res.json(room);
    } catch (error) {
      console.error("Error getting room:", error);
      res.status(500).json({ error: "Failed to get room" });
    }
  });

  app.get("/api/rooms/:id", async (req: Request, res: Response) => {
    try {
      const room = await storage.getRoom(req.params.id);
      if (!room) {
        return res.status(404).json({ error: "Room not found" });
      }
      res.json(room);
    } catch (error) {
      console.error("Error getting room:", error);
      res.status(500).json({ error: "Failed to get room" });
    }
  });

  app.get("/api/rooms/:id/players", async (req: Request, res: Response) => {
    try {
      const players = await storage.getPlayersInRoom(req.params.id);
      res.json(players);
    } catch (error) {
      console.error("Error getting players:", error);
      res.status(500).json({ error: "Failed to get players" });
    }
  });

  app.post("/api/rooms/:id/join", async (req: Request, res: Response) => {
    try {
      const { userId } = req.body;
      const room = await storage.getRoom(req.params.id);
      if (!room) {
        return res.status(404).json({ error: "Room not found" });
      }

      const players = await storage.getPlayersInRoom(req.params.id);
      if (players.length >= room.maxPlayers) {
        return res.status(400).json({ error: "Room is full" });
      }

      const player = await storage.addPlayerToRoom(req.params.id, userId);
      res.status(201).json(player);
    } catch (error) {
      console.error("Error joining room:", error);
      res.status(500).json({ error: "Failed to join room" });
    }
  });

  app.delete("/api/rooms/:id/players/:playerId", async (req: Request, res: Response) => {
    try {
      await storage.removePlayerFromRoom(req.params.playerId);
      res.status(204).send();
    } catch (error) {
      console.error("Error leaving room:", error);
      res.status(500).json({ error: "Failed to leave room" });
    }
  });

  app.patch("/api/rooms/:id", async (req: Request, res: Response) => {
    try {
      const room = await storage.updateRoom(req.params.id, req.body);
      if (!room) {
        return res.status(404).json({ error: "Room not found" });
      }
      res.json(room);
    } catch (error) {
      console.error("Error updating room:", error);
      res.status(500).json({ error: "Failed to update room" });
    }
  });

  app.get("/api/rooms", async (_req: Request, res: Response) => {
    try {
      const rooms = await storage.getActiveRooms();
      res.json(rooms);
    } catch (error) {
      console.error("Error getting rooms:", error);
      res.status(500).json({ error: "Failed to get rooms" });
    }
  });

  app.get("/api/users/:id/videos", async (req: Request, res: Response) => {
    try {
      const videos = await storage.getVideosByUser(req.params.id);
      res.json(videos);
    } catch (error) {
      console.error("Error getting videos:", error);
      res.status(500).json({ error: "Failed to get videos" });
    }
  });

  app.post("/api/users/:id/videos", async (req: Request, res: Response) => {
    try {
      const video = await storage.createVideo(req.params.id, req.body);
      res.status(201).json(video);
    } catch (error) {
      console.error("Error creating video:", error);
      res.status(500).json({ error: "Failed to create video" });
    }
  });

  return httpServer;
}
