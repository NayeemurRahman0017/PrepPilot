import express from 'express';
import {
    confirmCheckoutSession,
    createBillingPortalSession,
    createCheckoutSession,
    getSubscriptionStatus,
    handleStripeWebhook,
} from '../controllers/subscriptionController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/webhook', handleStripeWebhook);
router.use(protect);
router.get('/status', getSubscriptionStatus);
router.get('/checkout-session/:sessionId', confirmCheckoutSession);
router.post('/checkout', createCheckoutSession);
router.post('/billing-portal', createBillingPortalSession);

export default router;
