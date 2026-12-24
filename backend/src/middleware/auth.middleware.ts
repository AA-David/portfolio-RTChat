import type { RequestHandler } from 'express';
import { AppError } from '../utils/AppError.js';
import { verifyAccessToken } from '../utils/tokens.js';

export const authenticateToken: RequestHandler = (req, _res, next) => {
    const [scheme, token] = req.headers.authorization?.split(' ') ?? [];

    if (scheme !== 'Bearer' || !token) {
        throw new AppError('Token missing', 401);
    }

    req.user = { id: verifyAccessToken(token).sub };
    next();
};
