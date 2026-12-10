import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { FaCheckCircle } from 'react-icons/fa';
import { IoCloseCircle } from 'react-icons/io5';
import { subscriptionService } from '../services/subscriptionService';

const Pricing = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [billingCycle, setBillingCycle] = useState('monthly');
    const [subscription, setSubscription] = useState(null);
    const [paymentError, setPaymentError] = useState('');
    const [paymentLoading, setPaymentLoading] = useState(false);
    const canManageStripeBilling = subscription?.plan === 'premium'
        && subscription?.billingPortalAvailable;
    const searchParams = new URLSearchParams(location.search);
    const checkoutSucceeded = searchParams.get('checkout') === 'success';
    const checkoutSessionId = checkoutSucceeded ? searchParams.get('session_id') : null;

    useEffect(() => {
        let cancelled = false;
        if (!user) {
            setSubscription(null);
            return () => { cancelled = true; };
        }

        const loadSubscription = async () => {
            if (checkoutSessionId) {
                try {
                    await subscriptionService.confirmCheckoutSession(checkoutSessionId);
                } catch (error) {
                    if (!cancelled) {
                        setPaymentError(error.response?.data?.message || 'Unable to verify Stripe checkout.');
                    }
                }
            }

            try {
                const response = await subscriptionService.getStatus();
                if (!cancelled) {
                    setSubscription(response.data.data);
                    if (response.data.data.plan === 'premium') setPaymentError('');
                }
            } catch (error) {
                if (!cancelled) {
                    setPaymentError(error.response?.data?.message || 'Unable to load subscription status.');
                }
            }
        };
        loadSubscription();
        return () => { cancelled = true; };
    }, [user?.id, checkoutSessionId]);

    const features = {
        free: {
            name: 'Free',
            price: '৳0',
            description: 'Perfect for getting started with your career preparation',
            features: [
                // { name: 'Resume Analysis', included: true },
                { name: 'ATS Score Calculation', included: true },
                { name: 'Aptitude Tests', included: true },
                { name: 'Basic Resume Suggestions', included: true },
                { name: 'Interview Questions', included: '10 questions per resume' },
                { name: 'Concept Explanations', included: false },
                { name: 'Job Description Matching', included: false },
                { name: 'Resume Version History', included: 'Last 3 versions' },
                { name: 'AI Resume Rewrite', included: false },
                { name: 'Custom Interview Questions', included: false },
                { name: 'Priority Support', included: false },
                { name: 'Export as PDF', included: true },
                { name: 'Career Roadmap', included: 'Basic roadmap' },
            ],
            buttonText: subscription?.plan === 'premium' ? 'Included with Premium' : 'Current Plan',
            buttonClass: 'bg-gray-300 text-gray-700 cursor-not-allowed',
            popular: false,
        },
        premium: {
            name: 'Premium',
            price: billingCycle === 'monthly' ? '৳499' : '৳4,990',
            period: billingCycle === 'monthly' ? '/month' : '/year',
            description: 'Unlock your full potential with advanced AI features',
            features: [
                // { name: 'Resume Analysis', included: true, highlight: true },
                { name: 'ATS Score Calculation', included: true },
                { name: 'Aptitude Tests', included: true },
                { name: 'Advanced Resume Suggestions', included: true, highlight: true },
                { name: 'Interview Questions', included: '20 questions per resume', highlight: true },
                { name: 'Concept Explanations', included: true, highlight: true },
                { name: 'Job Description Matching', included: true, highlight: true },
                { name: 'Resume Version History', included: 'Unlimited versions', highlight: true },
                { name: 'AI Resume Rewrite', included: true, highlight: true },
                { name: 'Custom Interview Questions', included: true, highlight: true },
                { name: 'Priority Support', included: true, highlight: true },
                { name: 'Export as PDF', included: true },
                { name: 'Career Roadmap', included: 'Advanced roadmap with milestones' },
            ],
            buttonText: canManageStripeBilling
                ? 'Manage billing'
                : user ? 'Upgrade Now' : 'Get Started',
            buttonClass: 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg hover:shadow-xl',
            popular: true,
        },
    };

    const openBillingPortal = async () => {
        setPaymentLoading(true);
        setPaymentError('');
        try {
            const response = await subscriptionService.createBillingPortalSession();
            window.location.assign(response.data.data.url);
        } catch (error) {
            setPaymentError(error.response?.data?.message || 'Unable to open Stripe billing.');
            setPaymentLoading(false);
        }
    };

    const handleUpgrade = async () => {
        if (!user) {
            navigate('/login');
            return;
        }

        if (canManageStripeBilling) {
            await openBillingPortal();
            return;
        }

        setPaymentLoading(true);
        setPaymentError('');
        try {
            const response = await subscriptionService.createCheckoutSession(billingCycle);
            window.location.assign(response.data.data.url);
        } catch (error) {
            setPaymentError(error.response?.data?.message || 'Unable to open Stripe billing.');
            setPaymentLoading(false);
        }
    };

    return (
        <div className="px-4 py-8 sm:px-6 sm:py-14 lg:px-8">
            <div className="mx-auto max-w-7xl">
                {/* Header */}
                <div className="mx-auto mb-9 max-w-2xl text-center sm:mb-12">
                    <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-blue-700 shadow-sm">
                        Plans that grow with you
                    </p>
                    <h1 className="text-balance text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl md:text-5xl">
                        The right tools for your next move.
                    </h1>
                    <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
                        Start with the essentials, then unlock more support as your career goals grow.
                    </p>
                </div>

                {/* Billing Toggle */}
                <div className="mb-9 flex flex-wrap items-center justify-center gap-3 sm:mb-12 sm:gap-4" aria-label="Billing frequency">
                    <span className={`text-sm font-medium ${billingCycle === 'monthly' ? 'text-gray-900' : 'text-gray-500'}`}>
                        Monthly
                    </span>
                    <button
                        type="button"
                        aria-label="Switch billing frequency"
                        aria-pressed={billingCycle === 'yearly'}
                        onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'yearly' : 'monthly')}
                        className={`relative h-8 w-14 rounded-full transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${billingCycle === 'yearly' ? 'bg-blue-600' : 'bg-slate-200'}`}
                    >
                        <div
                            className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow-sm transition-transform duration-200 ease-in-out ${billingCycle === 'yearly' ? 'translate-x-6' : ''
                                }`}
                        />
                    </button>
                    <span className={`text-sm font-medium ${billingCycle === 'yearly' ? 'text-gray-900' : 'text-gray-500'}`}>
                        Yearly
                        <span className="ml-2 rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                            Save 17%
                        </span>
                    </span>
                </div>

                {paymentError && (
                    <div role="alert" className="mx-auto mb-6 max-w-3xl rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {paymentError}
                    </div>
                )}
                {checkoutSucceeded && (
                    <div role="status" className="mx-auto mb-6 max-w-3xl rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        <p>
                            {subscription?.plan === 'premium'
                                ? 'Payment successful. Premium access is now active.'
                                : 'Payment successful. Stripe is confirming your subscription; Premium access will appear as soon as the confirmation is received.'}
                        </p>
                        {subscription?.billingPortalAvailable && (
                            <button
                                type="button"
                                onClick={openBillingPortal}
                                disabled={paymentLoading}
                                className="mt-3 font-semibold underline disabled:cursor-wait disabled:opacity-60"
                            >
                                {paymentLoading ? 'Opening Stripe...' : 'View invoices'}
                            </button>
                        )}
                    </div>
                )}
                {new URLSearchParams(location.search).get('checkout') === 'cancelled' && (
                    <div role="status" className="mx-auto mb-6 max-w-3xl rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
                        Checkout was cancelled. No subscription was created.
                    </div>
                )}

                {/* Pricing Cards */}
                <div className="mx-auto grid max-w-5xl grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
                    {/* Free Plan */}
                    <div className={`relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md ${features.free.popular ? 'ring-2 ring-blue-500' : ''
                        }`}>
                        {features.free.popular && (
                            <div className="absolute top-0 right-0 bg-blue-500 text-white text-xs font-semibold px-4 py-1 rounded-bl-lg">
                                MOST POPULAR
                            </div>
                        )}
                        <div className="p-5 sm:p-7">
                            <h3 className="text-xl font-bold text-slate-900 sm:text-2xl">{features.free.name}</h3>
                            <div className="mt-4 flex items-baseline">
                                <span className="text-4xl font-bold tracking-tight text-slate-900">{features.free.price}</span>
                                <span className="ml-1 text-sm text-slate-500">/forever</span>
                            </div>
                            <p className="mt-3 text-sm leading-6 text-slate-600">{features.free.description}</p>

                            <button
                                className={`mt-6 w-full rounded-xl px-4 py-3 font-semibold transition-all duration-200 ${features.free.buttonClass}`}
                                disabled
                            >
                                {features.free.buttonText}
                            </button>

                            <div className="mt-8 space-y-4">
                                {features.free.features.map((feature, index) => (
                                    <div key={index} className="flex items-start">
                                        <div className="shrink-0 mt-1">
                                            {feature.included ? (
                                                <FaCheckCircle className='text-green-500 text-lg' />
                                            ) : (
                                                <IoCloseCircle className='text-gray-300 text-xl' />
                                            )}
                                        </div>
                                        <div className="ml-3">
                                            <span className={`text-sm ${feature.included ? 'text-gray-700' : 'text-gray-400'
                                                }`}>
                                                {feature.name}
                                                {typeof feature.included === 'string' && (
                                                    <span className="ml-1 text-xs text-blue-600 font-medium">
                                                        ({feature.included})
                                                    </span>
                                                )}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Premium Plan */}
                    <div className={`relative overflow-hidden rounded-2xl border border-blue-200 bg-white shadow-md transition-all duration-300 hover:shadow-lg ${features.premium.popular ? 'ring-2 ring-blue-500' : ''
                        }`}>
                        {features.premium.popular && (
                            <div className="absolute top-0 right-0 bg-linear-to-r from-blue-500 to-indigo-500 text-white text-xs font-semibold px-4 py-1 rounded-bl-lg">
                                BEST VALUE
                            </div>
                        )}
                        <div className="p-5 sm:p-7">
                            <h3 className="text-xl font-bold text-slate-900 sm:text-2xl">{features.premium.name}</h3>
                            <div className="mt-4 flex items-baseline">
                                <span className="text-4xl font-bold tracking-tight text-slate-900">{features.premium.price}</span>
                                <span className="ml-1 text-sm text-slate-500">{features.premium.period}</span>
                            </div>
                            <p className="mt-3 text-sm leading-6 text-slate-600">{features.premium.description}</p>
                            {subscription?.plan === 'premium' && subscription.currentPeriodEnd && (
                                <p className="mt-3 text-xs font-medium text-emerald-700">
                                    Premium active through {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                                </p>
                            )}
                            {subscription?.plan === 'premium' && subscription.cancelAtPeriodEnd && (
                                <p className="mt-2 text-xs font-medium text-amber-700">
                                    Subscription scheduled to cancel on {new Date(subscription.currentPeriodEnd).toLocaleDateString()}. Premium access remains until then.
                                </p>
                            )}

                            <button
                                onClick={handleUpgrade}
                                disabled={paymentLoading}
                                className={`mt-6 w-full rounded-xl px-4 py-3 font-semibold transition-all duration-200 disabled:cursor-wait disabled:opacity-60 ${features.premium.buttonClass}`}
                            >
                                {paymentLoading ? 'Opening Stripe...' : features.premium.buttonText}
                            </button>

                            <div className="mt-8 space-y-4">
                                {features.premium.features.map((feature, index) => (
                                    <div key={index} className="flex items-start">
                                        <div className="shrink-0 mt-1">
                                            {feature.included ? (
                                                <FaCheckCircle className={`${feature.highlight ? 'text-blue-500' : 'text-green-500'} text-lg
                                                `} />
                                            ) : (
                                                <IoCloseCircle className='text-gray-300 text-xl' />

                                            )}
                                        </div>
                                        <div className="ml-3">
                                            <span className={`text-sm ${feature.highlight ? 'text-gray-900 font-medium' : 'text-gray-700'
                                                }`}>
                                                {feature.name}
                                                {typeof feature.included === 'string' && (
                                                    <span className="ml-1 text-xs text-blue-600 font-medium">
                                                        ({feature.included})
                                                    </span>
                                                )}
                                            </span>
                                            {feature.highlight && (
                                                <span className="ml-2 text-xs text-blue-600 font-semibold bg-blue-50 px-2 py-0.5 rounded-full">
                                                    Premium
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* FAQ Section */}
                <div className="mx-auto mt-12 max-w-3xl sm:mt-16">
                    <h2 className="mb-6 text-center text-2xl font-bold tracking-tight text-slate-900 sm:mb-8 sm:text-3xl">
                        Frequently Asked Questions
                    </h2>
                    <div className="space-y-3">
                        <div className="collapse collapse-arrow bg-base-100 border border-base-300">
                            <input type="checkbox" name="pricing-faq" defaultChecked />
                            <div className="collapse-title font-semibold">What happens when I upgrade?</div>
                            <div className="collapse-content text-sm">
                                You'll get immediate access to all premium features including unlimited resume versions,
                                AI-powered resume rewrite, job description matching, and more personalized interview questions.
                            </div>
                        </div>
                        <div className="collapse collapse-arrow bg-base-100 border border-base-300">
                            <input type="checkbox" name="pricing-faq" />
                            <div className="collapse-title font-semibold">Can I cancel anytime?</div>
                            <div className="collapse-content text-sm">
                                Yes, you can cancel your premium subscription at any time. You'll continue to have access
                                until the end of your billing period.
                            </div>
                        </div>
                        <div className="collapse collapse-arrow bg-base-100 border border-base-300">
                            <input type="checkbox" name="pricing-faq" />
                            <div className="collapse-title font-semibold">What's included in the job description matching?</div>
                            <div className="collapse-content text-sm">
                                Upload any job description (from LinkedIn, company websites, etc.) and our AI will compare
                                it with your resume, showing you exactly what percentage you match and what skills you need to develop.
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Pricing;