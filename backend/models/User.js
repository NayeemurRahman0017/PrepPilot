import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const subscriptionSchema = new mongoose.Schema(
    {
        plan: {
            type: String,
            enum: ['free', 'premium'],
            default: 'free',
        },
        status: {
            type: String,
            enum: ['free', 'incomplete', 'active', 'trialing', 'past_due', 'canceled', 'expired'],
            default: 'free',
        },
        source: {
            type: String,
            enum: ['none', 'stripe', 'admin_test'],
            default: 'none',
        },
        currentPeriodEnd: Date,
        cancelAtPeriodEnd: {
            type: Boolean,
            default: false,
        },
        stripeCustomerId: {
            type: String,
            select: false,
        },
        stripeSubscriptionId: {
            type: String,
            select: false,
        },
        stripePriceId: {
            type: String,
            select: false,
        },
    },
    { _id: false }
);

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Please add a name'],
            trim: true,
            minlength: [2, 'Name must be at least 2 characters'],
        },
        email: {
            type: String,
            required: [true, 'Please add an email'],
            unique: true,
            trim: true,
            lowercase: true,
            match: [
                /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
                'Please add a valid email',
            ],
        },
        password: {
            type: String,
            required: false,
            minlength: [8, 'Password must be at least 8 characters'],
            select: false,
        },
        profileImage: {
            type: String,
            default: 'default-avatar.png',
        },
        profileImagePublicId: {
            type: String,
            select: false,
        },
        subscription: {
            type: subscriptionSchema,
            default: () => ({}),
        },
        // ================= Role-Based-Access-Control =================
        role: {
            type: String,
            enum: ['superadmin', 'jobposter', 'moderator', 'user'],
            default: 'user',
        },
        requestedRole: {
            type: String,
            enum: ['user', 'jobposter', null],
            default: null,
        },
        roleRequestStatus: {
            type: String,
            enum: ['none', 'pending', 'approved', 'rejected'],
            default: 'none',
        },
        permissions: {
            type: [String],
            default: [],
        },
        status: {
            type: String,
            enum: ['active', 'inactive', 'suspended'],
            default: 'active',
        },
        phone: {
            type: String,
            default: ''
        },
        location: {
            type: String,
            default: ''
        },
        bio: {
            type: String,
            default: '',
            maxlength: 500
        },
        jobTitle: {
            type: String,
            default: ''
        },
        company: {
            type: String,
            default: ''
        },
        website: {
            type: String,
            default: ''
        },
        linkedin: {
            type: String,
            default: ''
        },
        github: {
            type: String,
            default: ''
        },
        twitter: {
            type: String,
            default: ''
        },
        portfolio: {
            type: String,
            default: ''
        },
        skills: {
            type: [String]
            , default: []
        },
        languages: {
            type: [String]
            , default: []
        },
        preferences: {
            emailNotifications: {
                type: Boolean,
                default: true
            },
            jobAlerts: {
                type: Boolean,
                default: true
            },
            weeklyDigest: {
                type: Boolean,
                default: false
            },
            publicProfile: {
                type: Boolean,
                default: false
            },
        },
        suspendedReason: String,
        suspendedUntil: Date,
        lastLogin: Date,
        lastActivity: Date,
        loginCount: {
            type: Number,
            default: 0,
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
        },
        createdByAdmin: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Admin',
        },
        passwordResetToken: String,
        passwordResetExpires: Date,
        mustChangePassword: {
            type: Boolean,
            default: false,
        },
        temporaryPassword: {
            type: String,
            select: false,
        },
    },
    { timestamps: true }
);

// Hash password
userSchema.pre('save', async function () {
    if (!this.isModified('password')) return;
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

// Compare password
userSchema.methods.matchPassword = async function (enteredPassword) {
    if (!this.password) return false;
    return bcrypt.compare(enteredPassword, this.password);
};

// Check if user can perform action
userSchema.methods.can = function (permission) {
    if (this.role === 'superadmin') return true;
    return this.permissions.includes(permission);
};

// Check if account is active
userSchema.methods.isActive = function () {
    if (this.status !== 'active') return false;
    if (this.suspendedUntil && this.suspendedUntil > Date.now()) return false;
    return true;
};

// Indexes
userSchema.index({ role: 1 });
userSchema.index({ status: 1 });

const User = mongoose.model('User', userSchema);
export default User;