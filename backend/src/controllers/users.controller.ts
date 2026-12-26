import { type RequestHandler } from 'express';
import User from '../models/user.model.js';
import { AppError } from '../utils/AppError.js';
import Conversation from '../models/conversation.model.js';
import RefreshToken from '../models/refreshToken.model.js';
import { clearRefreshCookie } from '../utils/tokens.js';
import * as conversationsService from '../services/conversations.service.js';

// @desc Get my handle, pfp and email
// @route GET /api/users/me
// @access Self
export const getMe: RequestHandler = async (req, res) => {
    const user = await User.findById(req.user!.id)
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
export const getMyConversations: RequestHandler = async (req, res) => {
    const conversations = await Conversation.find({
        'members.user': req.user!.id,
    })
        .select('title icon')
        .lean();

    res.status(200).json(conversations);
};

// @desc Delete my account
// @route POST /api/users/me/delete
// @access Self
export const deleteMe: RequestHandler = async (req, res) => {
    let {
        newOwners = [],
    }: { newOwners: { conversationId: string; memberId: string }[] } =
        req.body ?? {};

    // Check all owned conversations are given
    const givenPairs = new Set(newOwners.map((owner) => owner.conversationId));
    const ownedConversationsCount = await Conversation.countDocuments({
        owner: req.user!.id,
        'members.1': { $exists: true }, // members array size > 1
    });
    if (givenPairs.size !== ownedConversationsCount) {
        throw new AppError(
            "Didn't transfer ownership of all owned conversations",
            400,
        );
    }

    await conversationsService.transferOwnership(req.user!.id, newOwners);

    // Remove user from all conversations they're part of
    const member = await Conversation.updateMany(
        { 'members.user': req.user!.id },
        { $pull: { members: { user: req.user!.id } } },
    );

    await Conversation.deleteMany({ members: { $size: 0 } });

    // Remove cookies
    const jti = await RefreshToken.deleteMany({ userId: req.user!.id });
    clearRefreshCookie(res);

    // "Delete" a user but keep references from messages, files, etc intact
    const anonymisedUser = await User.updateOne(
        { _id: req.user!.id, deletedAt: { $exists: false } },
        {
            $set: {
                handle: `deleted-${req.user!.id}`,
                deletedAt: new Date(),
            },
            $unset: {
                email: '',
                password: '',
                pfp: '',
            },
        },
    );

    res.status(204).json({});
};
