import Stripe from 'stripe';

export const getStripeClient = () => {
    if (!process.env.STRIPE_SECRET_KEY) {
        const error = new Error('Stripe billing is not configured.');
        error.statusCode = 503;
        throw error;
    }
    return new Stripe(process.env.STRIPE_SECRET_KEY);
};

export const cancelStripeSubscription = async (subscriptionId) => {
    if (!subscriptionId) return;

    const stripe = getStripeClient();
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    if (['canceled', 'incomplete_expired'].includes(subscription.status)) return;
    await stripe.subscriptions.cancel(subscriptionId);
};
