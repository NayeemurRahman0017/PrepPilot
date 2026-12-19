import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorMessage from '../common/ErrorMessage';
import { validateStrongPassword } from '../../utils/passwordValidation';
import { FaEye, FaEyeSlash, FaGoogle } from 'react-icons/fa';
import BrandMark from '../common/BrandMark';

const Signup = () => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
        accountType: 'user',
        company: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [showPasswords, setShowPasswords] = useState({
        password: false,
        confirmPassword: false,
    });

    const { signup, signInWithGoogle } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const { name, email, password, confirmPassword } = formData;

        // Validation
        if (!name || !email || !password || !confirmPassword) {
            setError('Please fill in all fields');
            return;
        }

        if (password !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        const passwordError = validateStrongPassword(password);
        if (passwordError) {
            setError(passwordError);
            return;
        }

        if (formData.accountType === 'jobposter' && !formData.company.trim()) {
            setError('Company name is required for a Job Poster account');
            return;
        }

        setIsLoading(true);
        setError('');

        const result = await signup({
            name,
            email,
            password,
            accountType: formData.accountType,
            company: formData.company,
        });

        if (result.success) {
            navigate('/dashboard');
        } else {
            setError(result.error || 'Signup failed. Please try again.');
        }

        setIsLoading(false);
    };

    const handleGoogleSignIn = async () => {
        setIsLoading(true);
        setError('');
        const result = await signInWithGoogle();
        if (!result.success) {
            setError(result.error || 'Google sign-in failed.');
            setIsLoading(false);
        }
    };

    return (
        <div className="grid min-h-[min(820px,calc(100vh-64px))] place-items-center bg-base-200 px-5 py-[clamp(22px,5vw,56px)] max-[700px]:min-h-[calc(100vh-64px)] max-[700px]:px-3.5 max-[700px]:py-5">
            <div className="grid min-h-152.5 w-full max-w-250 grid-cols-[.92fr_1.08fr] overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm animate-[slideUp_.35s_ease-out] max-[700px]:min-h-0 max-[700px]:grid-cols-1">
                <aside className="relative flex min-w-0 flex-col justify-between overflow-hidden border-r border-base-300 bg-base-300 p-[clamp(28px,4vw,46px)] text-base-content max-[700px]:hidden">
                    <Link to="/" className="inline-flex items-center gap-2.5 text-[1.05rem] font-bold text-base-content no-underline"><BrandMark className="size-8 rounded-[9px] border border-primary/20 bg-primary/10 text-primary" /> PrepPilot</Link>
                    <div className="relative z-10 my-auto py-14">
                        <span className="text-[.69rem] font-bold uppercase tracking-[.13em] text-primary">Make room for what's next</span>
                        <h1 className="my-3.75 max-w-97.5 text-[clamp(2rem,3.7vw,2.8rem)] font-bold leading-[1.08] tracking-tight text-base-content">Your ambition deserves a plan.</h1>
                        <p className="max-w-85 text-[.9rem] leading-[1.65] text-secondary">Bring your goals, preparation, and job search together in one place.</p>
                        <ul className="mt-8.5 grid list-none gap-4 p-0">
                            <li className="flex items-center gap-3 text-[.81rem] text-secondary"><span className="text-[.66rem] font-bold tracking-[.08em] text-primary">01</span> Get thoughtful resume feedback</li>
                            <li className="flex items-center gap-3 text-[.81rem] text-secondary"><span className="text-[.66rem] font-bold tracking-[.08em] text-primary">02</span> Practice with confidence</li>
                            <li className="flex items-center gap-3 text-[.81rem] text-secondary"><span className="text-[.66rem] font-bold tracking-[.08em] text-primary">03</span> Keep your next steps in view</li>
                        </ul>
                    </div>
                    <p className="relative z-10 m-0 text-[.72rem] text-(--text-muted)">Your career, moving forward.</p>
                </aside>
                <div className="flex flex-col justify-center p-[clamp(30px,5vw,60px)] max-[700px]:p-[clamp(28px,8vw,48px)]">
                    <div className="mb-7">
                        <span className="mb-5 grid size-9.5 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-lg text-primary">✦</span>
                        <p className="mb-1.75 text-[.69rem] font-bold uppercase tracking-[.13em] text-primary">Start for free</p>
                        <h2 className="m-0 text-[1.7rem] font-bold tracking-tight text-base-content">Create your account</h2>
                        <p className="mt-2 text-[.85rem] text-secondary">Set up your workspace and take your next step.</p>
                    </div>

                    <button
                        type="button"
                        onClick={handleGoogleSignIn}
                        disabled={isLoading}
                        className="btn btn-outline mb-4 w-full gap-2"
                    >
                        <FaGoogle aria-hidden="true" /> Continue with Google
                    </button>
                    <div className="divider my-1 text-xs text-secondary">or sign up with email</div>

                    <form className="grid gap-3.5" onSubmit={handleSubmit}>
                        <div className="grid gap-1.75">
                            <label className="text-[.77rem] font-semibold text-base-content" htmlFor="name">Full name</label>
                            <input
                                id="name"
                                name="name"
                                type="text"
                                value={formData.name}
                                onChange={handleChange}
                                className="input input-bordered h-11 w-full rounded-[10px]"
                                placeholder="Your name"
                                autoComplete="name"
                                required
                            />
                        </div>
                        <div className="grid gap-1.75">
                            <label className="text-[.77rem] font-semibold text-base-content" htmlFor="email">Email address</label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                value={formData.email}
                                onChange={handleChange}
                                className="input input-bordered w-full"
                                placeholder="you@example.com"
                                autoComplete="email"
                                required
                            />
                        </div>
                        <fieldset className="grid gap-2">
                            <legend className="mb-2 text-[.77rem] font-semibold text-base-content">Account type</legend>
                            <div className="grid grid-cols-2 gap-2">
                                <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-base-300 p-3">
                                    <input
                                        type="radio"
                                        name="accountType"
                                        value="user"
                                        checked={formData.accountType === 'user'}
                                        onChange={handleChange}
                                    />
                                    <span>
                                        <strong className="block text-sm">Normal User</strong>
                                        <small>Search and apply for jobs</small>
                                    </span>
                                </label>
                                <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-base-300 p-3">
                                    <input
                                        type="radio"
                                        name="accountType"
                                        value="jobposter"
                                        checked={formData.accountType === 'jobposter'}
                                        onChange={handleChange}
                                    />
                                    <span>
                                        <strong className="block text-sm">Job Poster</strong>
                                        <small>Post jobs (admin approval required)</small>
                                    </span>
                                </label>
                            </div>
                        </fieldset>
                        {formData.accountType === 'jobposter' && (
                            <div className="grid gap-1.75">
                                <label className="text-[.77rem] font-semibold text-base-content" htmlFor="company">Company name</label>
                                <input
                                    id="company"
                                    name="company"
                                    type="text"
                                    value={formData.company}
                                    onChange={handleChange}
                                    className="input input-bordered w-full"
                                    placeholder="Your company"
                                    required
                                />
                            </div>
                        )}
                        <div className="grid gap-1.75">
                            <label className="text-[.77rem] font-semibold text-base-content" htmlFor="password">Password</label>
                            <div className="relative">
                                <input
                                    id="password"
                                    name="password"
                                    type={showPasswords.password ? 'text' : 'password'}
                                    value={formData.password}
                                    onChange={handleChange}
                                    className="input input-bordered w-full pr-12"
                                    placeholder="Create a strong password"
                                    autoComplete="new-password"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPasswords((visible) => ({ ...visible, password: !visible.password }))}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-slate-700"
                                    aria-label={showPasswords.password ? 'Hide password' : 'Show password'}
                                    aria-pressed={showPasswords.password}
                                >
                                    {showPasswords.password ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
                                </button>
                            </div>
                            <p className="mt-1.5 text-xs text-(--text-muted)">
                                8+ characters, uppercase and lowercase letters, number, and special character.
                            </p>
                        </div>
                        <div className="grid gap-1.75">
                            <label className="text-[.77rem] font-semibold text-base-content" htmlFor="confirmPassword">Confirm password</label>
                            <div className="relative">
                                <input
                                    id="confirmPassword"
                                    name="confirmPassword"
                                    type={showPasswords.confirmPassword ? 'text' : 'password'}
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    className="input input-bordered w-full pr-12"
                                    placeholder="Enter your password again"
                                    autoComplete="new-password"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPasswords((visible) => ({ ...visible, confirmPassword: !visible.confirmPassword }))}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-slate-700"
                                    aria-label={showPasswords.confirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                                    aria-pressed={showPasswords.confirmPassword}
                                >
                                    {showPasswords.confirmPassword ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
                                </button>
                            </div>
                        </div>
                        <ErrorMessage message={error} onDismiss={() => setError('')} />
                        <button type="submit" disabled={isLoading} className="btn btn-primary mt-1 flex h-11.5 min-h-0 w-full gap-2.25 rounded-[10px]">
                            {isLoading ? <><LoadingSpinner size="sm" /> Creating account...</> : <>Create account <span className="text-lg leading-none" aria-hidden="true">→</span></>}
                        </button>
                    </form>

                    <p className="mt-5.75 text-center text-[.78rem] text-secondary">Already have an account? <Link className="ml-0.75 text-xs font-semibold text-primary no-underline hover:underline" to="/login">Sign in</Link></p>
                    <p className="mt-3.25 text-center text-[.67rem] leading-relaxed text-(--text-muted)">
                        By creating an account, you agree to our <a className="font-semibold text-primary no-underline hover:underline" href="#">Terms of Service</a> and <a className="font-semibold text-primary no-underline hover:underline" href="#">Privacy Policy</a>.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Signup;