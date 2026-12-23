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

  async function listUsers(req, res, next) {
    try {
      const limit = req.query?.limit ? Number(req.query.limit) : 100;
      const users = await authService.listUsers({ limit });
      return res.status(200).json({
        success: true,
        data: {
          users,
          totalUsers: users.length,
        },
      });
    } catch (error) {
      return next(error);
    }
  }

  return { signup, login, me, adminCheck, listUsers };
}

export default createAuthController;
