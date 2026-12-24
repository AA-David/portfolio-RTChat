import { type RequestHandler } from 'express';
import User from '../models/user.model.js';
import { AppError } from '../utils/AppError.js';
import Conversation from '../models/conversation.model.js';

// @desc Get my handle, pfp and email
// @route GET /api/users/me
// @access Self
export const getMe: RequestHandler = async (req, res) => {
    const user = await User.findById(req.user?.id)
        .select('handle pfp email')
        .lean();
    if (!user) throw new AppError('User not found', 404);

    const details = {
        handle: user.handle,
        pfp: user.pfp,
        email: user.email,
    };

    res.status(200).json(details);
};

// @desc Get my conversations (title, icon)
// @route GET /api/users/me/conversations
// @access Self
export const getMyConversations: RequestHandler = (req, res) => {};

// @desc Delete my account
// @route DELETE /api/users/me
// @access Self
export const deleteMe: RequestHandler = (req, res) => {};
