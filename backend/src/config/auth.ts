import type { CookieOptions } from 'express';

const requireEnv = (name: string): string => {
    const value = process.env[name];
    if (!value) {
        throw new Error(`${name} is not set`);
    }
    return value;
};

export const ACCESS_TOKEN_SECRET = requireEnv('JWT_SECRET');
export const REFRESH_TOKEN_SECRET = requireEnv('REFRESH_SECRET');

if (ACCESS_TOKEN_SECRET === REFRESH_TOKEN_SECRET) {
    throw new Error('JWT_SECRET and REFRESH_SECRET must be different');
}

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60; // 15 minutes
export const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

export const REFRESH_COOKIE_NAME = 'refreshToken';

// Shared by res.cookie and res.clearCookie: the options must match for the browser to clear it
export const refreshCookieOptions: CookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    path: '/auth',
    sameSite: 'strict',
};
