import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import env from '../config/env.js';
import AppError from '../utils/AppError.js';
import { formatSafeUser } from '../services/authService.js';

export function createAuthMiddleware({
  userModel = User,
  getJwtSecret = () => env.jwtSecret,
} = {}) {
  async function verifyToken(req, _res, next) {
    try {
      const authHeader = req.headers.authorization || '';
      if (!authHeader.startsWith('Bearer ')) {
        return next(new AppError('Authentication token is required.', 401, 'UNAUTHORIZED'));
      }

      const token = authHeader.slice(7).trim();
      if (!token) {
        return next(new AppError('Authentication token is required.', 401, 'UNAUTHORIZED'));
      }

      const secret = getJwtSecret();
      if (!secret) {
        return next(new AppError('Authentication is not configured.', 500, 'INTERNAL_ERROR'));
      }

      const decoded = jwt.verify(token, secret);
      const user = await userModel.findById(decoded.sub);
      if (!user) {
        return next(new AppError('User account no longer exists.', 401, 'UNAUTHORIZED'));
      }

      req.user = formatSafeUser(user);
      return next();
    } catch (error) {
      return next(error);
    }
  }

  function requireRole(...allowedRoles) {
    return (req, _res, next) => {
      if (!req.user) {
        return next(new AppError('Authentication is required.', 401, 'UNAUTHORIZED'));
      }

      if (!allowedRoles.includes(req.user.role)) {
        return next(
          new AppError('You do not have permission to perform this action.', 403, 'FORBIDDEN')
        );
      }

      return next();
    };
  }

  const requireAdmin = requireRole('admin');

  return { verifyToken, requireRole, requireAdmin };
}

export default createAuthMiddleware;
