import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { isValidId } from '../db/repository';
import { User } from '../models/user.model';
import { getJwtSecret } from '../services/otp.service';
import { AppError } from './error-handler';

interface JwtPayload {
  id: string;
  email: string;
  role: string;
  userId?: string; // For session cookie format
}

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  if (req.user) {
    return next();
  }
  try {
    const authHeader = req.headers.authorization;

    // Try Bearer token first
    let token = authHeader?.split(' ')[1];

    // If no Bearer token, try session cookie
    if (!token && req.cookies?.session) {
      token = req.cookies.session;

      // For session cookies, we need to decrypt them using the SESSION_SECRET
      // Session cookies use a different secret (SESSION_SECRET) than API tokens (JWT_SECRET)
      const SESSION_SECRET = process.env.SESSION_SECRET;
      if (SESSION_SECRET && token) {
        try {
          const sessionPayload = jwt.verify(token, SESSION_SECRET, {
            algorithms: ['HS256'],
          }) as unknown as JwtPayload;
          const identity = sessionPayload.userId || sessionPayload.id;
          const user = await (
            isValidId(identity)
              ? User.findById(identity)
              : User.findOne({ email: sessionPayload.email })
          ).select('email role emailVerified');
          if (!user?.emailVerified || user.email !== sessionPayload.email)
            throw new Error('Invalid session identity');
          req.user = { id: String(user._id), email: user.email, role: user.role };

          return next();
        } catch (sessionError) {
          // Fall through to try JWT_SECRET
        }
      }
    }

    if (!token) {
      throw new AppError('Authentication required', 401);
    }

    const JWT_SECRET = getJwtSecret();

    const decoded = jwt.verify(token, JWT_SECRET, {
      algorithms: ['HS256'],
    }) as unknown as JwtPayload;

    const user = await User.findById(decoded.id).select('email role emailVerified').lean();
    if (!user?.emailVerified) throw new AppError('Email verification required', 401);
    req.user = { id: String(user._id), email: user.email, role: user.role };

    next();
  } catch (error) {
    next(new AppError('Invalid or expired token', 401));
  }
};

export const optionalAuthenticate = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.headers.authorization && !req.cookies?.session) {
    return next();
  }

  return authenticate(req, res, (err?: unknown) => {
    if (err) {
      req.user = undefined;
    }
    next();
  });
};

export const authorize = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }

    if (!roles.includes(req.user.role)) {
      return next(new AppError('Insufficient permissions', 403));
    }

    next();
  };
};
