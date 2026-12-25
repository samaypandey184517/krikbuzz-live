export function createChatController(chatService) {
  async function listMessages(req, res, next) {
    try {
      const limit = req.query?.limit ? Number(req.query.limit) : 50;
      const messages = await chatService.listMessages(req.params.id, { limit });
      return res.status(200).json({
        success: true,
        messages,
        data: { messages },
      });
    } catch (error) {
      return next(error);
    }
  }

  async function postMessage(req, res, next) {
    try {
      const message = await chatService.postMessage({
        matchId: req.params.id,
        userId: req.user.id,
        username: req.user.name,
        role: req.user.role,
        text: req.validatedBody.text,
      });

      return res.status(201).json({
        success: true,
        message,
        data: { message },
      });
    } catch (error) {
      return next(error);
    }
  }

  return { listMessages, postMessage };
}

export default createChatController;
