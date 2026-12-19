import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorMessage from '../common/ErrorMessage';
import { FaEye, FaEyeSlash, FaGoogle } from 'react-icons/fa';
import BrandMark from '../common/BrandMark';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const { login, signInWithGoogle } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!email || !password) {
            setError('Please fill in all fields');
            return;
        }

        setIsLoading(true);
        setError('');

        const result = await login({ email, password });

        if (result.success) {
            navigate('/dashboard');
        } else {
            setError(result.error || 'Login failed. Please try again.');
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
                        <span className="text-[.69rem] font-bold uppercase tracking-[.13em] text-primary">Your next chapter starts here</span>
                        <h1 className="my-3.75 max-w-97.5 text-[clamp(2rem,3.7vw,2.8rem)] font-bold leading-[1.08] tracking-tight text-base-content">Make your next move your best one.</h1>
                        <p className="max-w-85 text-[.9rem] leading-[1.65] text-secondary">One calm, focused place to prepare for the opportunities ahead.</p>
                        <ul className="mt-8.5 grid list-none gap-4 p-0">
                            <li className="flex items-center gap-3 text-[.81rem] text-secondary"><span className="text-[.66rem] font-bold tracking-[.08em] text-primary">01</span> Build a resume that stands out</li>
                            <li className="flex items-center gap-3 text-[.81rem] text-secondary"><span className="text-[.66rem] font-bold tracking-[.08em] text-primary">02</span> Practice interviews at your pace</li>
                            <li className="flex items-center gap-3 text-[.81rem] text-secondary"><span className="text-[.66rem] font-bold tracking-[.08em] text-primary">03</span> Find a path that fits your goals</li>
                        </ul>
                    </div>
                    <p className="relative z-10 m-0 text-[.72rem] text-(--text-muted)">A little progress, every day.</p>
                </aside>
                <div className="flex flex-col justify-center p-[clamp(30px,5vw,60px)] max-[700px]:p-[clamp(28px,8vw,48px)]">
                    <div className="mb-7">
                        <span className="mb-5 grid size-9.5 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-lg text-primary">✦</span>
                        <p className="mb-1.75 text-[.69rem] font-bold uppercase tracking-[.13em] text-primary">Welcome back</p>
                        <h2 className="m-0 text-[1.7rem] font-bold tracking-tight text-base-content">Sign in to PrepPilot</h2>
                        <p className="mt-2 text-[.85rem] text-secondary">Pick up right where your career journey left off.</p>
                    </div>

                    <button
                        type="button"
                        onClick={handleGoogleSignIn}
                        disabled={isLoading}
                        className="btn btn-outline mb-4 w-full gap-2"
                    >
                        <FaGoogle aria-hidden="true" /> Continue with Google
                    </button>
                    <div className="divider my-1 text-xs text-secondary">or sign in with email</div>

                    <form className="grid gap-4.5" onSubmit={handleSubmit}>
                        <div className="grid gap-1.75">
                            <label className="text-[.77rem] font-semibold text-base-content" htmlFor="email">Email address</label>
                            <input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="input input-bordered h-11 w-full rounded-[10px]"
                                placeholder="you@example.com"
                                autoComplete="email"
                                required
                            />
                        </div>
                        <div className="grid gap-1.75">
                            <label className="text-[.77rem] font-semibold text-base-content" htmlFor="password">Password</label>
                            <div className="relative">
                                <input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="input input-bordered h-11 w-full rounded-[10px] pr-12"
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((visible) => !visible)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-slate-700"
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    aria-pressed={showPassword}
                                >
                                    {showPassword ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
                                </button>
                            </div>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-secondary" htmlFor="remember-me">
                                <input className="checkbox checkbox-primary checkbox-sm" id="remember-me" type="checkbox" />
                                <span>Remember me</span>
                            </label>
                            <a href="#" className="text-xs font-semibold text-primary no-underline hover:underline">Forgot password?</a>
                        </div>
                        <ErrorMessage message={error} onDismiss={() => setError('')} />
                        <button type="submit" disabled={isLoading} className="btn btn-primary mt-0 flex h-11.5 min-h-0 w-full gap-2.25 rounded-[10px]">
                            {isLoading ? <><LoadingSpinner size="sm" /> Signing in...</> : <>Sign in <span className="text-lg leading-none" aria-hidden="true">→</span></>}
                        </button>
                    </form>

                    <p className="mt-5.75 text-center text-[.78rem] text-secondary">New to PrepPilot? <Link className="ml-0.75 text-xs font-semibold text-primary no-underline hover:underline" to="/signup">Create an account</Link></p>
                </div>
            </div>
        </div>
    );
};

export default Login;