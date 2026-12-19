import User from '../../models/User.js';
import { resolveSubscription } from '../../config/subscription.js';
import { logAction } from '../../utils/auditLogger.js';

export const getSubscriptionAccounts = async (req, res) => {
    try {
        const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 100);
        const [users, total] = await Promise.all([
            User.find()
                .select('name email role subscription.plan subscription.status subscription.currentPeriodEnd subscription.source')
                .sort({ updatedAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            User.countDocuments(),
        ]);

        res.status(200).json({
            success: true,
            data: users.map((user) => ({
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                ...resolveSubscription(user),
                source: user.subscription?.source || 'none',
            })),
            pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        });
    } catch (error) {
        console.error('Get Subscription Accounts Error:', error);
        res.status(500).json({ success: false, message: 'Unable to load subscription accounts.' });
    }
};

export const grantTestPremiumAccess = async (req, res) => {
    if (process.env.NODE_ENV === 'production') {
        return res.status(403).json({
            success: false,
            message: 'Test Premium grants are disabled in production.',
        });
    }

    try {
        const user = await User.findById(req.params.id).select('+subscription.stripeCustomerId');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found.' });
        }
        if (user.subscription?.stripeCustomerId) {
            return res.status(409).json({
                success: false,
                message: 'Stripe-linked accounts cannot receive a test grant.',
            });
        }

        user.subscription.plan = 'premium';
        user.subscription.status = 'active';
        user.subscription.source = 'admin_test';
        user.subscription.currentPeriodEnd = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        await user.save();

        await logAction(req, 'SUBSCRIPTION_TEST_GRANT', {
            type: 'user',
            id: user._id,
            name: user.name,
            details: { plan: 'premium', durationDays: 7 },
        });

        res.status(200).json({
            success: true,
            message: 'Seven-day Premium test access granted.',
            data: {
                id: user._id,
                plan: resolveSubscription(user).plan,
                status: user.subscription.status,
                currentPeriodEnd: user.subscription.currentPeriodEnd,
                source: user.subscription.source,
            },
        });
    } catch (error) {
        console.error('Grant Test Premium Access Error:', error);
        res.status(500).json({ success: false, message: 'Unable to grant test Premium access.' });
    }
};
