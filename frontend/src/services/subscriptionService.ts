import axiosInstance from './axios';

export const subscriptionService = {
  getStatus: () =>
    axiosInstance.get('/subscription/status'),

  confirmCheckoutSession: (sessionId: string) =>
    axiosInstance.get(
      `/subscription/checkout-session/${encodeURIComponent(sessionId)}`
    ),

  createCheckoutSession: (billingCycle: string) =>
    axiosInstance.post('/subscription/checkout', { billingCycle }),

  createBillingPortalSession: () =>
    axiosInstance.post('/subscription/billing-portal'),
};