import mongoose from 'mongoose';
import validator from 'validator';
import bcrypt from 'bcrypt';

interface IUser {
    handle: string;
    email: string;
    password: string;
    pfp: string;
    deletedAt: Date;
}

interface IUserMethods {
    comparePassword(candidate: string): Promise<boolean>;
}

type UserModel = mongoose.Model<IUser, {}, IUserMethods>;

const UserSchema = new mongoose.Schema<IUser, UserModel, IUserMethods>(
    {
        handle: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            minlength: 3,
            maxlength: 30,
            validate: [
                (v: string) => /^[a-zA-Z0-9_]+$/.test(v),
                'Handle can only contain letters, numbers, and underscores',
            ],
        },
        email: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
            validate: [validator.isEmail, 'Please provide a valid email'],
        },
        password: {
            type: String,
            required: true,
            select: false,
        },
        // TODO: revisit the default for pfp
        pfp: {
            type: String,
            default: '',
            validate: [
                (v: string) => v === '' || validator.isURL(v),
                'Please provide a valid profile picture URL',
            ],
        },
        deletedAt: {
            type: Date,
            required: false,
        },
    },
    { timestamps: true },
);

UserSchema.pre('save', async function () {
    if (!this.isModified('password')) return;
    this.password = await bcrypt.hash(this.password, 10);
});

UserSchema.methods.comparePassword = async function comparePassword(
    candidate: string,
): Promise<boolean> {
    return bcrypt.compare(candidate, this.password);
};

UserSchema.index(
    { email: 1 },
    { unique: true, partialFilterExpression: { email: { $exists: true } } },
);

const User = mongoose.model<IUser, UserModel>('User', UserSchema);
export default User;
