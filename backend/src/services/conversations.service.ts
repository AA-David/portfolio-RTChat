import Conversation from '../models/conversation.model.js';
import { AppError } from '../utils/AppError.js';

// Transfer ownership 1 or more conversations
export const transferOwnership = async (
    userId: string,
    newOwners: { conversationId: string; memberId: string }[],
) => {
    // Check a pair is valid
    for (const user of newOwners) {
        const valid = await Conversation.findOne({
            _id: user.conversationId,
            owner: userId,
            'members.user': user.memberId,
        });
        if (!valid) {
            throw new AppError(
                'Not owner of conversation or member non-existant',
                400,
            );
        }

        if (userId === user.memberId) {
            throw new AppError('Already owner of conversation', 400);
        }
    }

    // Transfer ownership
    for (const user of newOwners) {
        const newOwner = await Conversation.findByIdAndUpdate(
            user.conversationId,
            {
                owner: user.memberId,
            },
        );
        if (!newOwner) throw new AppError('Could not promote to owner', 500);
    }

    return { msg: 'Ownership successfully transfered' };
};
