import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { getApiUrl, apiRequest } from "@/lib/query-client";
import type { Room, Player, User } from "@shared/schema";

interface GamePlayer extends Player {
  user: User;
}

interface GameContextType {
  room: Room | null;
  players: GamePlayer[];
  currentPlayer: Player | null;
  isConnected: boolean;
  createRoom: (hostId: string, roomData: { name: string; gameMode: string; maxPlayers: number; roundCount: number; timeLimit: number; isPrivate: boolean }) => Promise<Room>;
  joinRoom: (code: string, userId: string) => Promise<Room>;
  leaveRoom: () => Promise<void>;
  setReady: (isReady: boolean) => void;
  startGame: () => void;
  submitVote: (votedForId: string) => void;
  nextRound: () => void;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export function GameProvider({ children }: { children: ReactNode }) {
  const [room, setRoom] = useState<Room | null>(null);
  const [players, setPlayers] = useState<GamePlayer[]>([]);
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const apiUrl = getApiUrl();
    const socket = io(apiUrl, {
      transports: ["websocket", "polling"],
      autoConnect: true,
    });

    socket.on("connect", () => {
      setIsConnected(true);
    });

    socket.on("disconnect", () => {
      setIsConnected(false);
    });

    socket.on("players-updated", (data: { players: GamePlayer[] }) => {
      setPlayers(data.players);
    });

    socket.on("game-started", (data: { room: Room }) => {
      setRoom(data.room);
    });

    socket.on("round-complete", () => {
    });

    socket.on("next-round-started", (data: { roundNumber: number }) => {
      setRoom(prev => prev ? { ...prev, currentRound: data.roundNumber } : null);
    });

    socket.on("game-finished", (data: { players: GamePlayer[] }) => {
      setPlayers(data.players);
      setRoom(prev => prev ? { ...prev, status: "finished" } : null);
    });

    socket.on("error", (data: { message: string }) => {
      console.error("Socket error:", data.message);
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
    };
  }, []);

  const createRoom = useCallback(async (hostId: string, roomData: { name: string; gameMode: string; maxPlayers: number; roundCount: number; timeLimit: number; isPrivate: boolean }) => {
    const response = await apiRequest("POST", "/api/rooms", { hostId, ...roomData });
    const newRoom = await response.json();
    setRoom(newRoom);
    
    const playersResponse = await apiRequest("GET", `/api/rooms/${newRoom.id}/players`);
    const roomPlayers = await playersResponse.json();
    setPlayers(roomPlayers);
    
    const player = roomPlayers.find((p: GamePlayer) => p.userId === hostId);
    setCurrentPlayer(player || null);
    
    socketRef.current?.emit("join-room", { roomCode: newRoom.code, userId: hostId });
    
    return newRoom;
  }, []);

  const joinRoom = useCallback(async (code: string, userId: string) => {
    const roomResponse = await apiRequest("GET", `/api/rooms/code/${code.toUpperCase()}`);
    const foundRoom = await roomResponse.json();
    
    await apiRequest("POST", `/api/rooms/${foundRoom.id}/join`, { userId });
    
    setRoom(foundRoom);
    
    const playersResponse = await apiRequest("GET", `/api/rooms/${foundRoom.id}/players`);
    const roomPlayers = await playersResponse.json();
    setPlayers(roomPlayers);
    
    const player = roomPlayers.find((p: GamePlayer) => p.userId === userId);
    setCurrentPlayer(player || null);
    
    socketRef.current?.emit("join-room", { roomCode: foundRoom.code, userId });
    
    return foundRoom;
  }, []);

  const leaveRoom = useCallback(async () => {
    if (currentPlayer && room) {
      await apiRequest("DELETE", `/api/rooms/${room.id}/players/${currentPlayer.id}`);
      socketRef.current?.emit("leave-room", { playerId: currentPlayer.id });
    }
    setRoom(null);
    setPlayers([]);
    setCurrentPlayer(null);
  }, [currentPlayer, room]);

  const setReady = useCallback((isReady: boolean) => {
    if (currentPlayer) {
      socketRef.current?.emit("player-ready", { playerId: currentPlayer.id, isReady });
    }
  }, [currentPlayer]);

  const startGame = useCallback(() => {
    if (room) {
      socketRef.current?.emit("start-game", { roomId: room.id });
    }
  }, [room]);

  const submitVote = useCallback((votedForId: string) => {
    if (room && currentPlayer) {
      socketRef.current?.emit("submit-vote", {
        roundId: `round-${room.currentRound}`,
        voterId: currentPlayer.id,
        votedForId,
      });
    }
  }, [room, currentPlayer]);

  const nextRound = useCallback(() => {
    if (room) {
      socketRef.current?.emit("next-round", { roomId: room.id });
    }
  }, [room]);

  return (
    <GameContext.Provider
      value={{
        room,
        players,
        currentPlayer,
        isConnected,
        createRoom,
        joinRoom,
        leaveRoom,
        setReady,
        startGame,
        submitVote,
        nextRound,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error("useGame must be used within a GameProvider");
  }
  return context;
}
