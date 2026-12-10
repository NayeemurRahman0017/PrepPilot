import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { superAdminService } from '../../services/superAdminService';
import { ROLES } from '../../utils/roles';
import { FaArrowLeft, FaCheckCircle, FaEye, FaEyeSlash, FaTimes, FaUserPlus } from 'react-icons/fa';
import { validateStrongPassword } from '../../utils/passwordValidation';

const roleDescriptions = {
    superadmin: 'Full system access',
    moderator: 'Limited administrative access',
    jobposter: 'Can manage job postings',
    user: 'Standard user access',
};

const AddUser = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'user',
        status: 'active',
    });
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);
    const RoleIcon = ROLES[formData.role]?.icon;

    const generatePassword = () => {
        const groups = [
            'ABCDEFGHJKLMNPQRSTUVWXYZ',
            'abcdefghijkmnpqrstuvwxyz',
            '23456789',
            '!@#$%',
        ];
        const all = groups.join('');
        let pwd = groups.map((chars) => chars[Math.floor(Math.random() * chars.length)]).join('');
        while (pwd.length < 12) {
            pwd += all[Math.floor(Math.random() * all.length)];
        }
        setFormData({ ...formData, password: pwd });
        setShowPassword(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!formData.name || !formData.email || !formData.password) {
            setError('All fields are required');
            return;
        }

        const passwordError = validateStrongPassword(formData.password);
        if (passwordError) {
            setError(passwordError);
            return;
        }

        try {
            setLoading(true);
            await superAdminService.createUser(formData);
            setSuccess(true);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to create user');
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div className="mx-auto w-full max-w-2xl">
                <div className="rounded-3xl border border-slate-200 bg-white p-5 text-center shadow-sm sm:p-8">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50">
                        <FaCheckCircle className="h-7 w-7 text-emerald-700" aria-hidden="true" />
                    </div>
                    <h2 className="mb-2 text-2xl font-bold tracking-tight text-slate-950">User created successfully</h2>
                    <p className="mb-4 text-slate-600">
                        Account created for <strong>{formData.email}</strong>
                    </p>
                    <div className="alert alert-info mb-6">
                        <span>The user must change their password on first login.</span>
                    </div>
                    <div className="flex flex-col justify-center gap-2 sm:flex-row">
                        <button onClick={() => navigate('/admin/users')} className="btn btn-primary w-full sm:w-auto">
                            View All Users
                        </button>
                        <button
                            onClick={() => {
                                setSuccess(false);
                                setFormData({ name: '', email: '', password: '', role: 'user', status: 'active' });
                            }}
                            className="btn btn-ghost w-full sm:w-auto"
                        >
                            Add Another
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="mx-auto w-full max-w-2xl">
            <div className="mb-6">
                <button onClick={() => navigate('/admin/users')} className="mb-3 inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900">
                    <FaArrowLeft className="mr-2" aria-hidden="true" /> Back to Users
                </button>
                <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Add New User</h1>
                <p className="mt-1 text-sm text-slate-500">Create an account and assign a role</p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6">
                {error && (
                    <div className="alert alert-error mb-4">
                        <span>{error}</span>
                        <button onClick={() => setError('')} className="btn-sm btn btn-ghost" aria-label="Dismiss error">
                            <FaTimes aria-hidden="true" />
                        </button>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">Full name *</label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            placeholder="John Doe"
                            required
                        />
                    </div>

                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">Email address *</label>
                        <input
                            type="email"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            placeholder="john@example.com"
                            required
                        />
                    </div>

                    <div>
                        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                            <label className="label-text font-medium">Password *</label>
                            <button
                                type="button"
                                onClick={generatePassword}
                                className="text-left text-xs font-medium text-blue-700 hover:underline"
                            >
                                Generate Secure Password
                            </button>
                        </div>
                        <div className="relative">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 pr-10 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                placeholder="Strong password"
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
                            >
                                {showPassword ? <FaEyeSlash /> : <FaEye />}
                            </button>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-500">
                            8+ characters, uppercase and lowercase letters, number, and special character.
                        </p>
                    </div>

                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">Role *</label>
                        <select
                            value={formData.role}
                            onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                            {Object.entries(ROLES).map(([key, val]) => (
                                <option key={key} value={key}>
                                    {val.label}
                                </option>
                            ))}
                        </select>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
                            {RoleIcon && <RoleIcon aria-hidden="true" />}
                            {roleDescriptions[formData.role]}
                        </p>
                    </div>

                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">Account status</label>
                        <select
                            value={formData.status}
                            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>
                    </div>

                    <div className="alert alert-info">
                        <span className="text-sm">
                            The user will receive login instructions. They must change password on first login.
                        </span>
                    </div>

                    <div className="flex flex-col gap-2 pt-4 sm:flex-row">
                        <button
                            type="button"
                            onClick={() => navigate('/admin/users')}
                            className="min-h-11 flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="min-h-11 flex-1 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {loading ? 'Creating...' : (
                                <>
                                    <FaUserPlus className="mr-2" /> Create User
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddUser;