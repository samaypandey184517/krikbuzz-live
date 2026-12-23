/**
 * Tracks active WebSocket client wrappers grouped by matchId.
 */
export function createRoomManager() {
  const rooms = new Map();

  function addClient(matchId, client) {
    if (!rooms.has(matchId)) {
      rooms.set(matchId, new Set());
    }
    rooms.get(matchId).add(client);
  }

  function removeClient(matchId, client) {
    const room = rooms.get(matchId);
    if (!room) return;
    room.delete(client);
    if (room.size === 0) {
      rooms.delete(matchId);
    }
  }

  function getClients(matchId) {
    return rooms.get(matchId) || new Set();
  }

  function getAllClients() {
    const all = [];
    for (const room of rooms.values()) {
      for (const client of room) {
        all.push(client);
      }
    }
    return all;
  }

  function getClientCount(matchId) {
    if (matchId) {
      return rooms.get(matchId)?.size || 0;
    }
    let count = 0;
    for (const room of rooms.values()) {
      count += room.size;
    }
    return count;
  }

  function clear() {
    rooms.clear();
  }

  return {
    addClient,
    removeClient,
    getClients,
    getAllClients,
    getClientCount,
    clear,
  };
}

export default createRoomManager;
