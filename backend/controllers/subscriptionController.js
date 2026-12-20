import User from '../models/User.js';
import { resolveSubscription } from '../config/subscription.js';
import { getStripeClient } from '../utils/stripeBilling.js';

const getFrontendUrl = () => {
    const url = process.env.FRONTEND_URL?.split(',')[0]?.trim();
    if (!url) {
        const error = new Error('FRONTEND_URL is required for Stripe billing.');
        error.statusCode = 503;
        throw error;
    }
    return url.replace(/\/+$/, '');
};

export const getSubscriptionStatus = async (req, res) => {
    try {
        const { plan, status, currentPeriodEnd, entitlements } = resolveSubscription(req.user);
        const user = await User.findById(req.user._id).select('+subscription.stripeCustomerId');

        res.status(200).json({
            success: true,
            data: {
                plan,
                status,
                currentPeriodEnd,
                entitlements,
                billingPortalAvailable: Boolean(user?.subscription?.stripeCustomerId),
                cancelAtPeriodEnd: Boolean(user?.subscription?.cancelAtPeriodEnd),
                source: req.user.subscription?.source || 'none',
            },
        });
    } catch (error) {
        console.error('Get Subscription Status Error:', error);
        res.status(500).json({ success: false, message: 'Unable to load subscription status.' });
    }
};

export const createCheckoutSession = async (req, res) => {
    try {
        const { billingCycle } = req.body;
        if (!['monthly', 'yearly'].includes(billingCycle)) {
            return res.status(400).json({
                success: false,
                message: 'Choose a monthly or yearly billing cycle.',
            });
        }

        const stripe = getStripeClient();
        const priceId = billingCycle === 'monthly'
            ? process.env.STRIPE_MONTHLY_PRICE_ID
            : process.env.STRIPE_YEARLY_PRICE_ID;
        if (!priceId) {
            return res.status(503).json({
                success: false,
                message: `Stripe ${billingCycle} pricing is not configured.`,
            });
        }

        const user = await User.findById(req.user._id).select('+subscription.stripeCustomerId');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found.' });
        }

        if (resolveSubscription(user).plan === 'premium') {
            return res.status(409).json({
                success: false,
                message: 'Your Premium subscription is already active. Use billing management instead.',
            });
        }

        let customerId = user.subscription?.stripeCustomerId;
        if (!customerId) {
            const customer = await stripe.customers.create({
                email: user.email,
                name: user.name,
                metadata: { userId: user._id.toString() },
            });
            customerId = customer.id;
            user.subscription.stripeCustomerId = customerId;
            await user.save();
        }

        const frontendUrl = getFrontendUrl();
        const session = await stripe.checkout.sessions.create({
            mode: 'subscription',
            customer: customerId,
            client_reference_id: user._id.toString(),
            line_items: [{ price: priceId, quantity: 1 }],
            metadata: { userId: user._id.toString(), billingCycle },
            subscription_data: {
                metadata: { userId: user._id.toString(), billingCycle },
            },
            success_url: `${frontendUrl}/pricing?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${frontendUrl}/pricing?checkout=cancelled`,
        });

        res.status(200).json({ success: true, data: { url: session.url } });
    } catch (error) {
        console.error('Create Stripe Checkout Session Error:', error);
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode ? error.message : 'Unable to start checkout.',
        });
    }
};

export const createBillingPortalSession = async (req, res) => {
    try {
        const stripe = getStripeClient();
        const user = await User.findById(req.user._id).select('+subscription.stripeCustomerId');
        const customerId = user?.subscription?.stripeCustomerId;
        if (!customerId) {
            return res.status(404).json({
                success: false,
                message: 'No Stripe billing account is linked to this user.',
            });
        }

        const portal = await stripe.billingPortal.sessions.create({
            customer: customerId,
            return_url: `${getFrontendUrl()}/pricing?billing=returned`,
        });
        res.status(200).json({ success: true, data: { url: portal.url } });
    } catch (error) {
        console.error('Create Stripe Billing Portal Session Error:', error);
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode ? error.message : 'Unable to open billing management.',
        });
    }
};

const syncStripeSubscription = async (stripeSubscription) => {
    const customerId = typeof stripeSubscription.customer === 'string'
        ? stripeSubscription.customer
        : stripeSubscription.customer?.id;
    const userId = stripeSubscription.metadata?.userId;
    const userQuery = userId
        ? { _id: userId }
        : { 'subscription.stripeCustomerId': customerId };
    const user = await User.findOne(userQuery).select(
        '+subscription.stripeCustomerId +subscription.stripeSubscriptionId +subscription.stripePriceId'
    );

    if (!user) {
        console.error('Stripe subscription is not associated with a PrepPilot user.');
        return;
    }

    const statuses = new Set(['active', 'trialing', 'past_due', 'canceled', 'incomplete']);
    const mappedStatus = statuses.has(stripeSubscription.status)
        ? stripeSubscription.status
        : 'expired';
    const item = stripeSubscription.items?.data?.[0];
    user.subscription.plan = ['active', 'trialing', 'past_due'].includes(mappedStatus)
        ? 'premium'
        : 'free';
    user.subscription.status = mappedStatus;
    user.subscription.source = 'stripe';
    const currentPeriodEnd = stripeSubscription.current_period_end
        ?? item?.current_period_end;
    user.subscription.currentPeriodEnd = currentPeriodEnd
        ? new Date(currentPeriodEnd * 1000)
        : undefined;
    user.subscription.cancelAtPeriodEnd = Boolean(stripeSubscription.cancel_at_period_end);
    user.subscription.stripeCustomerId = customerId;
    user.subscription.stripeSubscriptionId = stripeSubscription.id;
    user.subscription.stripePriceId = item?.price?.id;
    await user.save();
};

export const confirmCheckoutSession = async (req, res) => {
    try {
        const stripe = getStripeClient();
        const user = await User.findById(req.user._id).select('+subscription.stripeCustomerId');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found.' });
        }

        const session = await stripe.checkout.sessions.retrieve(req.params.sessionId, {
            expand: ['subscription'],
        });
        const userId = user._id.toString();
        const customerId = typeof session.customer === 'string'
            ? session.customer
            : session.customer?.id;

        if (
            session.mode !== 'subscription'
            || session.client_reference_id !== userId
            || session.metadata?.userId !== userId
            || (user.subscription?.stripeCustomerId
                && customerId !== user.subscription.stripeCustomerId)
        ) {
            return res.status(404).json({
                success: false,
                message: 'Checkout session not found for this user.',
            });
        }

        if (session.status !== 'complete' || !session.subscription) {
            return res.status(202).json({
                success: true,
                data: { plan: 'free', status: 'pending' },
            });
        }

        const stripeSubscription = typeof session.subscription === 'string'
            ? await stripe.subscriptions.retrieve(session.subscription)
            : session.subscription;
        if (stripeSubscription.metadata?.userId !== userId) {
            return res.status(404).json({
                success: false,
                message: 'Subscription not found for this user.',
            });
        }

        await syncStripeSubscription(stripeSubscription);
        const updatedUser = await User.findById(user._id);
        const access = resolveSubscription(updatedUser);

        res.status(access.plan === 'premium' ? 200 : 202).json({
            success: true,
            data: { plan: access.plan, status: access.status },
        });
    } catch (error) {
        console.error('Confirm Stripe Checkout Session Error:', error);
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode ? error.message : 'Unable to verify Stripe checkout.',
        });
    }
};

export const handleStripeWebhook = async (req, res) => {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret || !process.env.STRIPE_SECRET_KEY) {
        return res.status(503).json({ success: false, message: 'Stripe webhooks are not configured.' });
    }

    let stripe;
    let event;
    try {
        stripe = getStripeClient();
        event = stripe.webhooks.constructEvent(
            req.body,
            req.headers['stripe-signature'],
            webhookSecret
        );
    } catch (error) {
        console.error('Stripe webhook signature verification failed:', error.message);
        return res.status(400).json({ success: false, message: 'Invalid Stripe webhook signature.' });
    }

    try {
        if (event.type === 'checkout.session.completed') {
            const checkoutSession = event.data.object;
            if (checkoutSession.subscription) {
                const subscription = await stripe.subscriptions.retrieve(
                    checkoutSession.subscription
                );
                await syncStripeSubscription(subscription);
            }
        } else if ([
            'customer.subscription.created',
            'customer.subscription.updated',
            'customer.subscription.deleted',
        ].includes(event.type)) {
            await syncStripeSubscription(event.data.object);
        }

        res.status(200).json({ received: true });
    } catch (error) {
        console.error('Stripe webhook processing failed:', error);
        res.status(500).json({ success: false, message: 'Unable to process Stripe webhook.' });
    }
};
