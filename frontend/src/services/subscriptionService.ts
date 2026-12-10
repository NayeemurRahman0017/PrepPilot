import axiosInstance from './axios';

export const subscriptionService = {
    getStatus: () => axiosInstance.get('/subscription/status'),
    confirmCheckoutSession: (sessionId) =>
        axiosInstance.get(`/subscription/checkout-session/${encodeURIComponent(sessionId)}`),
    createCheckoutSession: (billingCycle) =>
        axiosInstance.post('/subscription/checkout', { billingCycle }),
    createBillingPortalSession: () => axiosInstance.post('/subscription/billing-portal'),
};
