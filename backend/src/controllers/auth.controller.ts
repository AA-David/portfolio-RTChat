import type { RequestHandler, Response } from 'express';
import User from '../models/user.model.js';
import RefreshToken from '../models/refreshToken.model.js';
import { AppError } from '../utils/AppError.js';
import {
    clearRefreshCookie,
    getRefreshCookie,
    setRefreshCookie,
    signAccessToken,
    signRefreshToken,
    verifyRefreshToken,
} from '../utils/tokens.js';

const isNonEmptyString = (value: unknown): value is string =>
    typeof value === 'string' && value !== '';

// Creates a refresh token record, sets the refresh cookie and returns a new access token
const startSession = async (res: Response, userId: string) => {
    const record = await RefreshToken.createForUser(userId);
    setRefreshCookie(res, signRefreshToken(userId, record.id));
    return signAccessToken(userId);
};

// Clears the dead cookie, then fails the request with a 401
function rejectRefresh(res: Response, message: string): never {
    clearRefreshCookie(res);
    throw new AppError(message, 401);
}

// @desc Log in with email or handle, returns an access token and sets the refresh cookie
// @route POST /auth/login
// @access Public
export const login: RequestHandler = async (req, res) => {
    const { handle, email, password } = req.body ?? {};
    if (
        !isNonEmptyString(password) ||
        !(isNonEmptyString(email) || isNonEmptyString(handle))
    ) {
        throw new AppError('All fields are required', 400);
    }

    // Only plain strings reach the query, so operators like { $ne: null } can't be injected
    const identifiers = [
        ...(isNonEmptyString(email) ? [{ email }] : []),
        ...(isNonEmptyString(handle) ? [{ handle }] : []),
    ];

    const user = await User.findOne({ $or: identifiers }).select('+password');
    if (!user || user.deletedAt || !(await user.comparePassword(password))) {
        throw new AppError('Invalid credentials', 401);
    }

    res.json({ accessToken: await startSession(res, user.id) });
};

// @desc Log out: revoke this session's refresh token and clear the cookie
// @route POST /auth/logout
// @access Public
export const logout: RequestHandler = async (req, res) => {
    const token = getRefreshCookie(req);

    if (token) {
        let jti: string | undefined;
        try {
            jti = verifyRefreshToken(token).jti;
        } catch (err) {
            // A bad or expired token has nothing to revoke; anything else is a real error
            if (!(err instanceof AppError)) throw err;
        }
        if (jti) await RefreshToken.findByIdAndDelete(jti);
    }

    clearRefreshCookie(res);
    res.status(204).end();
};

// @desc Create an account
// @route POST /auth/register
// @access Public
export const register: RequestHandler = async (req, res) => {
    const { handle, email, password } = req.body ?? {};
    if (
        !isNonEmptyString(handle) ||
        !isNonEmptyString(email) ||
        !isNonEmptyString(password)
    ) {
        throw new AppError(
            'Handle, email, and password fields are all required',
            400,
        );
    }

    await User.create({ handle, email, password });
    res.status(201).json({ message: 'Account created' });
};

// @desc Swap the refresh cookie for a new access token and a rotated refresh cookie
// @route POST /auth/refresh
// @access Public (needs the refresh cookie)
export const refreshTokenHandler: RequestHandler = async (req, res) => {
    const token = getRefreshCookie(req);
    if (!token) {
        throw new AppError('Refresh token missing', 401);
    }

    let payload;
    try {
        payload = verifyRefreshToken(token);
    } catch {
        rejectRefresh(res, 'Invalid or expired token');
    }

    // Each refresh token works once. A valid token with no record was already used or revoked
    const record = await RefreshToken.findByIdAndDelete(payload.jti);
    if (!record) {
        await RefreshToken.deleteMany({ userId: payload.sub });
        rejectRefresh(res, 'Refresh token revoked');
    }

    const user = await User.findById(payload.sub);
    if (!user) {
        await RefreshToken.deleteMany({ userId: payload.sub });
        rejectRefresh(res, 'User not found');
    }

    res.json({ accessToken: await startSession(res, user.id) });
};
