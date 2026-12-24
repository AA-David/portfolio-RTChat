import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import {
    ACCESS_TOKEN_SECRET,
    ACCESS_TOKEN_TTL_SECONDS,
    REFRESH_COOKIE_NAME,
    REFRESH_TOKEN_SECRET,
    REFRESH_TOKEN_TTL_SECONDS,
    refreshCookieOptions,
} from '../config/auth.js';
import type { AccessTokenPayload, RefreshTokenPayload } from '../types/auth.js';
import { AppError } from './AppError.js';

const ALGORITHM = 'HS256';

const isAccessPayload = (decoded: unknown): decoded is AccessTokenPayload =>
    typeof decoded === 'object' &&
    decoded !== null &&
    'sub' in decoded &&
    typeof decoded.sub === 'string';

const isRefreshPayload = (decoded: unknown): decoded is RefreshTokenPayload =>
    isAccessPayload(decoded) &&
    'jti' in decoded &&
    typeof decoded.jti === 'string' &&
    mongoose.isObjectIdOrHexString(decoded.jti);

export const signAccessToken = (userId: string): string =>
    jwt.sign({ sub: userId }, ACCESS_TOKEN_SECRET, {
        algorithm: ALGORITHM,
        expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    });

export const signRefreshToken = (userId: string, jti: string): string =>
    jwt.sign({ sub: userId, jti }, REFRESH_TOKEN_SECRET, {
        algorithm: ALGORITHM,
        expiresIn: REFRESH_TOKEN_TTL_SECONDS,
    });

export const verifyAccessToken = (token: string): AccessTokenPayload => {
    try {
        const decoded = jwt.verify(token, ACCESS_TOKEN_SECRET, {
            algorithms: [ALGORITHM],
        });
        if (isAccessPayload(decoded)) return decoded;
    } catch {
        // falls through to the 401 below
    }
    throw new AppError('Invalid or expired token', 401);
};

export const verifyRefreshToken = (token: string): RefreshTokenPayload => {
    try {
        const decoded = jwt.verify(token, REFRESH_TOKEN_SECRET, {
            algorithms: [ALGORITHM],
        });
        if (isRefreshPayload(decoded)) return decoded;
    } catch {
        // falls through to the 401 below
    }
    throw new AppError('Invalid or expired token', 401);
};

export const getRefreshCookie = (req: Request): string | undefined => {
    const token: unknown = req.cookies?.[REFRESH_COOKIE_NAME];
    return typeof token === 'string' && token !== '' ? token : undefined;
};

export const setRefreshCookie = (res: Response, token: string): void => {
    res.cookie(REFRESH_COOKIE_NAME, token, {
        ...refreshCookieOptions,
        maxAge: REFRESH_TOKEN_TTL_SECONDS * 1000,
    });
};

export const clearRefreshCookie = (res: Response): void => {
    res.clearCookie(REFRESH_COOKIE_NAME, refreshCookieOptions);
};
