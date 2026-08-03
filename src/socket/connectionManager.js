// In-memory userId -> Set<socketId> map for multi-device presence tracking.
// A user only counts as "offline" once their last active socket disconnects.
const connections = new Map();

export const addConnection = (userId, socketId) => {
  if (!connections.has(userId)) {
    connections.set(userId, new Set());
  }
  connections.get(userId).add(socketId);
};

/** Returns true if this was the user's last remaining connection. */
export const removeConnection = (userId, socketId) => {
  const sockets = connections.get(userId);
  if (!sockets) return false;
  sockets.delete(socketId);
  if (sockets.size === 0) {
    connections.delete(userId);
    return true;
  }
  return false;
};

export const isOnline = (userId) => connections.has(userId);
