import Chat from '../models/Chat.js';
import Match from '../models/Match.js';
import AppError from '../utils/AppError.js';

export function createChatService({
  chatModel = Chat,
  matchModel = Match,
  aiService,
  onMessageApproved = null,
} = {}) {
  async function findMatchDoc(matchId) {
    if (matchId === 'demo') {
      return matchModel.findOne({ slug: 'demo' });
    }
    return matchModel.findById(matchId);
  }

  async function postMessage({ matchId, userId, username, role, text }) {
    const matchDoc = await findMatchDoc(matchId);
    if (!matchDoc) {
      throw new AppError('Match not found.', 404, 'NOT_FOUND');
    }

    const resolvedMatchId = matchDoc.slug || String(matchDoc.id || matchDoc._id);

    // Moderate BEFORE saving or broadcasting.
    const moderation = await aiService.moderateChatMessage(text);
    if (!moderation.allowed) {
      throw new AppError(
        moderation.reason || 'Message rejected by moderation.',
        422,
        'MODERATION_REJECTED'
      );
    }

    const created = await chatModel.create({
      matchId: resolvedMatchId,
      userId,
      username,
      role: role === 'admin' ? 'admin' : 'fan',
      message: text,
      moderationStatus: 'approved',
    });

    const plain = typeof created.toJSON === 'function' ? created.toJSON() : created;
    const messagePayload = {
      ...plain,
      id: String(plain.id || plain._id),
      text: plain.text || plain.message,
    };

    if (typeof onMessageApproved === 'function') {
      onMessageApproved({ matchId: resolvedMatchId, message: messagePayload });
    }

    return messagePayload;
  }

  async function listMessages(matchId, { limit = 50 } = {}) {
    const matchDoc = await findMatchDoc(matchId);
    if (!matchDoc) {
      throw new AppError('Match not found.', 404, 'NOT_FOUND');
    }

    const resolvedMatchId = matchDoc.slug || String(matchDoc.id || matchDoc._id);
    const safeLimit = Math.min(Math.max(1, Number(limit) || 50), 100);

    const query = chatModel.find({ matchId: resolvedMatchId, isDeleted: false });
    let docs;
    if (typeof query?.sort === 'function') {
      const sorted = query.sort({ createdAt: -1 });
      docs = typeof sorted?.limit === 'function' ? await sorted.limit(safeLimit) : await sorted;
    } else {
      docs = await query;
    }

    const list = Array.isArray(docs) ? docs : [];
    return list
      .map((doc) => {
        const plain = typeof doc.toJSON === 'function' ? doc.toJSON() : doc;
        return {
          ...plain,
          id: String(plain.id || plain._id),
          text: plain.text || plain.message,
        };
      })
      .reverse();
  }

  return { postMessage, listMessages };
}

export default createChatService;
