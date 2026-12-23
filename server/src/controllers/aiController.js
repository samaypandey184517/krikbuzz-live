export function createAiController(aiService) {
  async function askMatch(req, res, next) {
    try {
      const result = await aiService.askMatch({
        matchId: req.params.id,
        userId: req.user.id,
        question: req.validatedBody.question,
      });

      return res.status(200).json({
        success: true,
        answer: result.answer,
        data: result,
      });
    } catch (error) {
      return next(error);
    }
  }

  return { askMatch };
}

export default createAiController;
