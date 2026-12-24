import mongoose, { type HydratedDocument } from 'mongoose';
import { REFRESH_TOKEN_TTL_SECONDS } from '../config/auth.js';

interface IRefreshToken {
    userId: mongoose.Types.ObjectId;
    expiresAt: Date;
}

interface RefreshTokenModel extends mongoose.Model<IRefreshToken> {
    createForUser(userId: string): Promise<HydratedDocument<IRefreshToken>>;
}

const RefreshTokenSchema = new mongoose.Schema<
    IRefreshToken,
    RefreshTokenModel
>({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true,
    },
    expiresAt: {
        type: Date,
        required: true,
        expires: 0,
    },
});

RefreshTokenSchema.statics.createForUser = function (userId: string) {
    return this.create({
        userId,
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000),
    });
};

const RefreshToken = mongoose.model<IRefreshToken, RefreshTokenModel>(
    'RefreshToken',
    RefreshTokenSchema,
);
export default RefreshToken;
