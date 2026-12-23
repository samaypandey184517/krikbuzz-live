export function createAuthController(authService) {
  async function signup(req, res, next) {
    try {
      const { token, user } = await authService.signup(req.validatedBody);
      return res.status(201).json({
        success: true,
        token,
        user,
        data: { token, user },
      });
    } catch (error) {
      return next(error);
    }
  }

  async function login(req, res, next) {
    try {
      const { token, user } = await authService.login(req.validatedBody);
      return res.status(200).json({
        success: true,
        token,
        user,
        data: { token, user },
      });
    } catch (error) {
      return next(error);
    }
  }

  async function me(req, res, next) {
    try {
      const user = await authService.getMe(req.user.id);
      return res.status(200).json({
        success: true,
        user,
        data: { user },
      });
    } catch (error) {
      return next(error);
    }
  }

  function adminCheck(req, res) {
    return res.status(200).json({
      success: true,
      data: {
        authorized: true,
        role: req.user.role,
      },
    });
  }

  return { signup, login, me, adminCheck };
}

export default createAuthController;
