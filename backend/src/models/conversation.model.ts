import mongoose, { type HydratedDocument } from 'mongoose';

const MEMBER_ROLES = ['admin', 'member'] as const;
type MemberRole = (typeof MEMBER_ROLES)[number];

interface IMember {
    user: mongoose.Types.ObjectId;
    role: MemberRole;
}

interface IConversation {
    title?: string;
    icon?: string;
    owner: mongoose.Types.ObjectId;
    members: IMember[];
}

const MemberSchema = new mongoose.Schema<IMember>(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        role: {
            type: String,
            enum: MEMBER_ROLES,
            required: true,
            default: 'member',
        },
    },
    {
        _id: false,
    },
);

const ConversationSchema = new mongoose.Schema(
    {
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        members: {
            type: [MemberSchema],
            default: [],
        },
        title: {
            type: String,
            trim: true,
            maxlength: 100,
            // TODO: revisit the default for title
            default: '',
        },
        icon: {
            type: String,
            // TODO: revisit the default for icon
            default: '',
        },
    },
    { timestamps: true },
);

ConversationSchema.pre(
    'validate',
    function (this: HydratedDocument<IConversation>) {
        const ownerIsMember = this.members.some((m) =>
            m.user.equals(this.owner),
        );
        if (!ownerIsMember) {
            this.invalidate('owner', 'The owner must be one of the members');
        }
    },
);

ConversationSchema.path('members').validate((members: IMember[]) => {
    const ids = members.map((m) => String(m.user));
    return new Set(ids).size === ids.length;
}, 'A user can only be a member once');

ConversationSchema.path('members').validate(
    (members: unknown[]) => members.length >= 2,
    'A conversation needs at least two members',
);

const Conversation = mongoose.model('Conversation', ConversationSchema);
export default Conversation;
