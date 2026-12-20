import { Link } from 'react-router-dom';
import {
    LuArrowRight, LuBadgeCheck, LuBrain, LuBriefcaseBusiness, LuCheck,
    LuFileText, LuMap, LuMessageSquareText, LuTrendingUp, LuX,
} from 'react-icons/lu';
import { useAuth } from '../context/useAuth';
import demoVideo from '../assets/preppilot_demo_voice_captions.mp4';

const features = [
    {
        icon: LuFileText,
        title: 'Resume intelligence',
        description: 'Get an ATS score and focused suggestions to make your experience easier to understand.',
        to: '/resume',
    },
    {
        icon: LuMessageSquareText,
        title: 'Interview practice',
        description: 'Prepare with role-specific questions and feedback that helps you find your next answer.',
        to: '/interview',
    },
    {
        icon: LuMap,
        title: 'Career planning',
        description: 'Turn a role you’re working toward into a practical roadmap with clear milestones.',
        to: '/roadmap',
    },
    {
        icon: LuBriefcaseBusiness,
        title: 'Job discovery',
        description: 'Explore opportunities, save promising roles, and keep applications organized.',
        to: '/jobs',
    },
    {
        icon: LuBrain,
        title: 'Skill assessment',
        description: 'Build confidence in your strengths with focused aptitude practice.',
        to: '/aptitude',
    },
    {
        icon: LuTrendingUp,
        title: 'Progress in view',
        description: 'Keep your preparation and career activity together in one workspace.',
        to: '/dashboard',
    },
];

const steps = [
    { number: '01', title: 'Get clear on your story', description: 'Build a resume that reflects your experience and the work you want to do.' },
    { number: '02', title: 'Prepare with purpose', description: 'Practice interviews and strengthen the skills your next role calls for.' },
    { number: '03', title: 'Take your next step', description: 'Explore opportunities and keep your applications moving forward.' },
];

const freePlanFeatures = [
    { text: 'ATS score calculation', included: true },
    { text: 'Aptitude tests', included: true },
    { text: 'Basic resume suggestions', included: true },
    { text: '10 interview questions per resume', included: true },
    { text: 'AI resume rewrite', included: false },
    { text: 'Concept explanations', included: false },
    { text: 'Job description matching', included: false },
];

const premiumPlanFeatures = [
    { text: 'Everything in Free', included: true },
    { text: '20 interview questions per resume', included: true },
    { text: 'AI resume rewrite', included: true },
    { text: 'Concept explanations', included: true },
    { text: 'Job description matching', included: true },
    { text: 'Unlimited version history', included: true },
    { text: 'Priority support', included: true },
];

const platformTools = [
    { icon: LuFileText, label: 'Resume studio', detail: 'Tell your story clearly', to: '/resume' },
    { icon: LuMessageSquareText, label: 'Interview practice', detail: 'Prepare with purpose', to: '/interview' },
    { icon: LuMap, label: 'Career roadmap', detail: 'Plan your next steps', to: '/roadmap' },
    { icon: LuBriefcaseBusiness, label: 'Job discovery', detail: 'Explore opportunities', to: '/jobs' },
];

const Home = () => {
    const { user } = useAuth();

    return (
        <div className="home-page">
            <section className="home-hero" aria-labelledby="home-title">
                <div className="home-hero-grid" aria-hidden="true" />
                <div className="home-hero-layout">
                    <div className="home-hero-copy">
                        <p className="home-hero-eyebrow"><span /> PREPPILOT <i>/</i> CAREER DEVELOPMENT</p>
                        <h1 id="home-title">Move your career forward, <span>with intention.</span></h1>
                        <p className="home-hero-description">
                            Thoughtful tools for your resume, interviews, and job search—brought together in one calm, focused workspace.
                        </p>
                        <div className="home-hero-actions">
                            {user ? (
                                <Link to="/dashboard" className="btn btn-primary btn-lg">
                                    Open your workspace <LuArrowRight aria-hidden="true" />
                                </Link>
                            ) : (
                                <>
                                    <Link to="/signup" className="btn btn-primary btn-lg">
                                        Get started for free <LuArrowRight aria-hidden="true" />
                                    </Link>
                                    <Link to="/pricing" className="btn btn-outline btn-neutral btn-lg">Explore plans</Link>
                                </>
                            )}
                        </div>
                        <div className="home-hero-proof">
                            <span><LuBadgeCheck aria-hidden="true" /> Free plan available</span>
                            <span><LuBadgeCheck aria-hidden="true" /> No credit card required</span>
                        </div>
                    </div>

                    <div className="home-career-art" role="img" aria-label="A career journey from resume preparation to interview practice and new opportunities">
                        <svg className="home-career-path" viewBox="0 0 620 400" fill="none" aria-hidden="true">
                            <path className="career-art-orbit" d="M310 18C464 18 585 99 585 200S464 382 310 382 35 301 35 200 156 18 310 18Z" />
                            <circle className="career-orbit-traveler" r="3">
                                <animateMotion
                                    dur="24s"
                                    repeatCount="indefinite"
                                    path="M310 18C464 18 585 99 585 200S464 382 310 382 35 301 35 200 156 18 310 18Z"
                                    calcMode="linear"
                                />
                            </circle>
                            <path className="career-path-base" pathLength="1000" d="M56 326C174 325 177 208 304 220S427 87 562 91" />
                            <path className="career-path-dash" d="M56 326C174 325 177 208 304 220S427 87 562 91" />
                            <circle className="career-path-halo career-path-halo-start" cx="56" cy="326" r="11" />
                            <circle className="career-path-halo" cx="304" cy="220" r="13" />
                            <circle className="career-path-halo career-path-halo-end" cx="562" cy="91" r="12" />
                            <circle className="career-path-point" cx="56" cy="326" r="5" />
                            <circle className="career-path-point" cx="304" cy="220" r="5" />
                            <circle className="career-path-point career-path-point-end" cx="562" cy="91" r="5" />
                            <circle className="career-path-traveler-halo" r="8">
                                <animateMotion
                                    dur="9s"
                                    repeatCount="indefinite"
                                    path="M56 326C174 325 177 208 304 220S427 87 562 91"
                                    keyPoints="0;1"
                                    keyTimes="0;1"
                                    calcMode="linear"
                                />
                            </circle>
                            <circle className="career-path-traveler" r="3">
                                <animateMotion
                                    dur="9s"
                                    repeatCount="indefinite"
                                    path="M56 326C174 325 177 208 304 220S427 87 562 91"
                                    keyPoints="0;1"
                                    keyTimes="0;1"
                                    calcMode="linear"
                                />
                                <animate
                                    attributeName="opacity"
                                    values="0;1;1;0"
                                    keyTimes="0;.08;.88;1"
                                    dur="9s"
                                    repeatCount="indefinite"
                                />
                            </circle>
                        </svg>
                        <span className="career-art-particle career-art-particle-one" aria-hidden="true" />
                        <span className="career-art-particle career-art-particle-two" aria-hidden="true" />
                        <span className="career-art-particle career-art-particle-three" aria-hidden="true" />
                        <div className="home-resume-preview" aria-hidden="true">
                            <div className="home-resume-header">
                                <span className="home-resume-mark"><LuFileText /></span>
                                <span className="home-resume-heading-lines"><i /><i /></span>
                            </div>
                            <span className="home-resume-section-label">PROFILE</span>
                            <span className="home-resume-line home-resume-line-wide" />
                            <span className="home-resume-line home-resume-line-medium" />
                            <span className="home-resume-section-label">EXPERIENCE</span>
                            <span className="home-resume-entry home-resume-entry-first">
                                <i className="home-resume-entry-dot" />
                                <span><i /><i /><i /></span>
                            </span>
                            <span className="home-resume-entry home-resume-entry-second">
                                <i className="home-resume-entry-dot" />
                                <span><i /><i /></span>
                            </span>
                            <span className="home-resume-scan" />
                        </div>
                        <div className="home-art-node home-art-node-resume">
                            <span className="home-art-icon"><LuFileText aria-hidden="true" /></span>
                            <span><small>01 / YOUR STORY</small><strong>Resume, refined</strong></span>
                        </div>
                        <div className="home-art-node home-art-node-interview">
                            <span className="home-art-icon"><LuMessageSquareText aria-hidden="true" /></span>
                            <span><small>02 / YOUR PRACTICE</small><strong>Interview, prepared</strong></span>
                        </div>
                        <div className="home-art-node home-art-node-opportunity">
                            <span className="home-art-icon"><LuBriefcaseBusiness aria-hidden="true" /></span>
                            <span><small>03 / WHAT'S NEXT</small><strong>Opportunity, in view</strong></span>
                        </div>
                        <span className="home-art-caption">A thoughtful path, at your pace.</span>
                    </div>
                </div>
            </section>

            <section id="career-tools" className="home-tool-strip" aria-label="PrepPilot tools">
                <div className="home-tool-strip-inner">
                    <p className="home-tool-strip-heading">One connected workspace <span>for every step of your search</span></p>
                    <div className="home-tool-links">
                        {platformTools.map(({ icon: Icon, label, detail, to }) => (
                            <Link key={label} to={to} className="home-tool-link">
                                <span className="home-tool-icon"><Icon aria-hidden="true" /></span>
                                <span><strong>{label}</strong><small>{detail}</small></span>
                                <LuArrowRight className="home-tool-arrow" aria-hidden="true" />
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            <section className="home-video-section" aria-labelledby="home-video-title">
                <div className="home-video-inner">
                    <div className="home-video-copy">
                        <p className="home-section-eyebrow">A LOOK INSIDE PREPPILOT</p>
                        <h2 id="home-video-title">A calmer way to prepare for what’s next.</h2>
                        <p>See how resume insights, interview practice, and career planning come together in one workspace.</p>
                        <ul>
                            <li><LuBadgeCheck aria-hidden="true" /> Tools for every step of your search</li>
                            <li><LuBadgeCheck aria-hidden="true" /> AI assistance when you need a starting point</li>
                        </ul>
                        <Link to={user ? '/dashboard' : '/signup'} className="home-video-link">
                            {user ? 'Open your workspace' : 'Explore PrepPilot'} <LuArrowRight aria-hidden="true" />
                        </Link>
                    </div>
                    <div className="home-demo-frame">
                        <div className="home-demo-topbar">
                            <div className="home-demo-controls" aria-hidden="true"><span /><span /><span /></div>
                            <span className="home-demo-location">PrepPilot <i>/</i> Product preview</span>
                            <span className="home-demo-status"><span /> Product tour</span>
                        </div>
                        <video
                            className="home-demo-video"
                            src={`${demoVideo}#t=2`}
                            controls
                            playsInline
                            preload="metadata"
                            aria-label="PrepPilot product demonstration"
                        >
                            Your browser does not support HTML video.
                        </video>
                    </div>
                </div>
            </section>

            <section id="features" className="home-section home-features" aria-labelledby="features-title">
                <div className="home-section-inner">
                    <header className="home-section-heading">
                        <p className="home-section-eyebrow">THE CAREER TOOLKIT</p>
                        <h2 id="features-title">A stronger foundation for what’s next.</h2>
                        <p>Practical support for the moments that move your career forward.</p>
                    </header>
                    <div className="home-feature-grid">
                        {features.map(({ icon: Icon, title, description, to }) => (
                            <Link to={to} key={title} className="home-feature-card">
                                <span className="home-feature-icon"><Icon aria-hidden="true" /></span>
                                <span className="home-feature-content">
                                    <strong>{title}</strong>
                                    <span>{description}</span>
                                </span>
                                <LuArrowRight className="home-feature-arrow" aria-hidden="true" />
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            <section id="how-it-works" className="home-section home-process" aria-labelledby="process-title">
                <div className="home-section-inner">
                    <header className="home-section-heading">
                        <p className="home-section-eyebrow">A CLEARER WAY FORWARD</p>
                        <h2 id="process-title">A little structure changes everything.</h2>
                        <p>Start where you are. Build momentum one step at a time.</p>
                    </header>
                    <div className="home-step-grid">
                        {steps.map(({ number, title, description }) => (
                            <article className="home-step" key={number}>
                                <span className="home-step-number">{number}</span>
                                <h3>{title}</h3>
                                <p>{description}</p>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            <section id="pricing" className="home-section home-pricing" aria-labelledby="pricing-title">
                <div className="home-section-inner">
                    <header className="home-section-heading home-section-heading-centered">
                        <p className="home-section-eyebrow">SIMPLE, TRANSPARENT PRICING</p>
                        <h2 id="pricing-title">Start with what you need.</h2>
                        <p>Begin for free, then choose more support when it makes sense.</p>
                    </header>
                    <div className="home-plan-grid">
                        <PlanCard
                            name="Free"
                            price="৳0"
                            cadence="forever"
                            description="A thoughtful place to begin."
                            features={freePlanFeatures}
                            action={user ? 'Open workspace' : 'Get started for free'}
                            to={user ? '/dashboard' : '/signup'}
                        />
                        <PlanCard
                            name="Premium"
                            price="৳499"
                            cadence="per month"
                            description="More room to refine your approach."
                            features={premiumPlanFeatures}
                            action="Compare plans"
                            to="/pricing"
                            featured
                        />
                    </div>
                </div>
            </section>

            <section className="home-final-cta" aria-labelledby="home-cta-title">
                <div className="home-final-cta-inner">
                    <div>
                        <p className="home-section-eyebrow">YOUR NEXT STEP STARTS HERE</p>
                        <h2 id="home-cta-title">Build a career that feels like yours.</h2>
                        <p>Make space for your next opportunity with PrepPilot.</p>
                    </div>
                    <Link to={user ? '/dashboard' : '/signup'} className="btn btn-primary btn-lg">
                        {user ? 'Open your workspace' : 'Create your free account'}
                        <LuArrowRight aria-hidden="true" />
                    </Link>
                </div>
            </section>
        </div>
    );
};

const PlanCard = ({ name, price, cadence, description, features: planFeatures, action, to, featured = false }) => (
    <article className={`home-plan-card${featured ? ' is-featured' : ''}`}>
        <div className="home-plan-header">
            <span className="home-plan-name">{name}</span>
            <p>{description}</p>
            <div className="home-plan-price">{price}<small>/{cadence}</small></div>
        </div>
        <ul className="home-plan-features">
            {planFeatures.map(({ text, included }) => (
                <li key={text} className={included ? '' : 'not-included'}>
                    {included ? <LuCheck aria-hidden="true" /> : <LuX aria-hidden="true" />}
                    <span>{text}</span>
                </li>
            ))}
        </ul>
        <Link to={to} className={featured ? 'btn btn-primary home-plan-action' : 'btn btn-outline btn-neutral home-plan-action'}>
            {action}<LuArrowRight aria-hidden="true" />
        </Link>
    </article>
);

export default Home;
