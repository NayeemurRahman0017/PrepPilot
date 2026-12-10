import { useState, useEffect, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { LuShieldCheck } from 'react-icons/lu';
import { useAdminContext } from '../../context/AdminContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ThemeToggle from '../../components/ui/ThemeToggle';

interface AdminLoginForm {
    email: string;
    password: string;
    adminSecret: string;
}

const AdminLogin = () => {
    const [formData, setFormData] = useState<AdminLoginForm>({
        email: '',
        password: '',
        adminSecret: '',
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const { login, admin } = useAdminContext();
    const navigate = useNavigate();

    useEffect(() => {
        if (admin) {
            navigate('/admin/dashboard');
        }
    }, [admin, navigate]);

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError('');

        if (!formData.email || !formData.password || !formData.adminSecret) {
            setError('Please fill in all fields');
            return;
        }

        setLoading(true);

        const result = await login(formData);

        setLoading(false);

        if (result.success) {
            navigate('/admin/dashboard');
        } else {
            setError(result.error);
        }
    };

    return (
        <div className="admin-login-page relative flex min-h-screen items-center justify-center px-4 py-8 sm:py-12">
            <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
                <ThemeToggle size="sm" />
            </div>

            <div className="w-full max-w-md">
                <div className="admin-login-card overflow-hidden rounded-3xl">
                    <div className="admin-login-header border-b border-slate-100 px-6 py-7 text-center sm:px-8 sm:py-8">
                        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50">
                            <LuShieldCheck
                                className="h-7 w-7 text-blue-700"
                                aria-hidden="true"
                            />
                        </div>

                        <h2 className="text-2xl font-bold tracking-tight text-slate-950">
                            Admin Portal
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Secure access required
                        </p>
                    </div>

                    <div className="p-5 sm:p-8">
                        {error && (
                            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-400/20 dark:bg-red-400/10 dark:text-red-200">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Email
                                </label>

                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            email: e.target.value,
                                        })
                                    }
                                    className="input input-bordered w-full"
                                    placeholder="admin@example.com"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Password
                                </label>

                                <input
                                    type="password"
                                    value={formData.password}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            password: e.target.value,
                                        })
                                    }
                                    className="input input-bordered w-full"
                                    placeholder="••••••••"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Admin Access Key
                                </label>

                                <input
                                    type="password"
                                    value={formData.adminSecret}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            adminSecret: e.target.value,
                                        })
                                    }
                                    className="input input-bordered w-full"
                                    placeholder="Enter admin access key"
                                    required
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="flex w-full items-center justify-center rounded-xl bg-zinc-800 px-4 py-3 text-sm font-semibold text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
                            >
                                {loading ? (
                                    <>
                                        <LoadingSpinner size="sm" />
                                        <span className="ml-2">
                                            Authenticating...
                                        </span>
                                    </>
                                ) : (
                                    'Sign In to Admin Panel'
                                )}
                            </button>
                        </form>

                        <div className="mt-6 text-center text-xs text-gray-500">
                            Protected by multi-factor authentication
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminLogin;