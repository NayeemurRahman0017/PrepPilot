import { useState, useEffect } from 'react';
import { FaBriefcase, FaCamera, FaCog, FaCrown, FaExclamationTriangle, FaFileAlt, FaLock, FaMapMarkerAlt, FaTimes, FaUser, FaCheckCircle } from 'react-icons/fa';
import { useAuth } from '../context/useAuth';
import { authService } from '../services/authService';
import { subscriptionService } from '../services/subscriptionService';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ProfileTabs from '../components/profile/ProfileTabs';
import ProfileOverview from '../components/profile/ProfileOverview';
import ProfileInfo from '../components/profile/ProfileInfo';
import PasswordChange from '../components/profile/PasswordChange';
import Preferences from '../components/profile/Preferences';
import DangerZone from '../components/profile/DangerZone';

const Profile = () => {
    const { user, updateUser, logout } = useAuth();
    const [activeTab, setActiveTab] = useState('overview');
    const [stats, setStats] = useState(null);
    const [subscription, setSubscription] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        const fetchStats = async () => {
            try {
                setLoading(true);
                const res = await authService.getUserStats();
                setStats(res.data.data);
            } catch {
                setError('Failed to load profile data');
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    useEffect(() => {
        let cancelled = false;
        subscriptionService.getStatus()
            .then((response) => {
                if (!cancelled) setSubscription(response.data.data);
            })
            .catch((err) => {
                console.error('Unable to load profile subscription status:', err);
            });

        return () => { cancelled = true; };
    }, []);

    const handleProfileUpdate = async (data) => {
        setError('');
        setSuccess('');
        try {
            const res = await authService.updateProfile(data);
            updateUser(res.data.user);
            setSuccess('Profile updated successfully!');
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to update profile');
            throw err;
        }
    };

    const handleImageUpdate = async (image) => {
        try {
            const res = await authService.updateProfileImage(image);
            updateUser({ ...user, profileImage: res.data.profileImage });
            setSuccess('Profile picture updated!');
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to update image');
        }
    };

    const handlePasswordChange = async (data) => {
        setError('');
        setSuccess('');
        try {
            await authService.updatePassword(data);
            setSuccess('Password updated successfully!');
            setTimeout(() => setSuccess(''), 3000);
            return true;
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to update password');
            return false;
        }
    };

    const handleDeleteAccount = async (password) => {
        try {
            await authService.deleteAccount(password);
            await logout();
            window.location.href = '/';
        } catch (err) {
            throw new Error(err.response?.data?.message || 'Failed to delete account');
        }
    };

    if (loading) return <LoadingSpinner fullScreen />;

    const tabs = [
        { id: 'overview', label: 'Overview', icon: <FaUser /> },
        { id: 'info', label: 'Personal Info', icon: <FaFileAlt /> },
        { id: 'password', label: 'Security', icon: <FaLock /> },
        { id: 'preferences', label: 'Preferences', icon: <FaCog /> },
        { id: 'danger', label: 'Danger Zone', icon: <FaExclamationTriangle /> },
    ];

    return (
        <div className="profile-page mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            {/* Header Card */}
            <section className="profile-header group mb-6 overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-sm transition-shadow duration-300 hover:shadow-md">
                <div className="profile-header-banner flex flex-col items-center gap-5 bg-linear-to-r from-blue-50 via-white to-indigo-50 px-5 py-7 sm:flex-row sm:gap-7 sm:px-8 sm:py-8">
                    <div className="relative">
                        <div className="profile-avatar-surface flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-blue-100 shadow-lg ring-1 ring-blue-100 transition-transform duration-300 group-hover:scale-[1.03] sm:h-32 sm:w-32">
                            {user.profileImage && user.profileImage !== 'default-avatar.png' ? (
                                <img
                                    src={user.profileImage}
                                    alt={user.name}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <span className="text-4xl font-bold text-blue-700 sm:text-5xl">
                                    {user.name?.charAt(0).toUpperCase()}
                                </span>
                            )}
                        </div>
                        <label
                            htmlFor="avatar-upload"
                            className="absolute bottom-0 right-0 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-blue-600 shadow-md transition duration-200 hover:scale-105 hover:bg-blue-700 focus-within:ring-4 focus-within:ring-blue-200"
                            title="Change picture"
                        >
                            <FaCamera className="h-4 w-4 text-white" aria-hidden="true" />
                            <input
                                id="avatar-upload"
                                type="file"
                                accept="image/*"
                                className="hidden"
                                aria-label="Change profile picture"
                                onChange={(e) => {
                                    const file = e.target.files[0];
                                    e.target.value = '';
                                    if (file) {
                                        if (file.size > 2 * 1024 * 1024) {
                                            setError('Image must be less than 2MB');
                                            return;
                                        }
                                        const reader = new FileReader();
                                        reader.onloadend = () => handleImageUpdate(reader.result);
                                        reader.readAsDataURL(file);
                                    }
                                }}
                            />
                        </label>
                    </div>

                    <div className="min-w-0 flex-1 text-center sm:text-left">
                        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-blue-600">Your account</p>
                        <h1 className="profile-header-title wrap-break-word text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">{user.name}</h1>
                        <p className="mt-1 break-all text-sm text-slate-600 sm:text-base">{user.email}</p>
                        {user.jobTitle && (
                            <p className="mt-2 text-sm text-slate-600">
                                <FaBriefcase className="mr-1 inline-block text-blue-600" aria-hidden="true" />
                                {user.jobTitle} {user.company && `@ ${user.company}`}
                            </p>
                        )}
                        <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                            <span className="profile-meta-badge inline-flex min-h-8 items-center rounded-full border border-blue-100 bg-white px-3 py-1 text-xs font-medium capitalize text-slate-700 shadow-sm">
                                {user.role}
                            </span>
                            {subscription?.plan === 'premium' && (
                                <span
                                    aria-label="Premium subscription"
                                    className="profile-meta-badge inline-flex min-h-8 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 shadow-sm"
                                >
                                    <FaCrown aria-hidden="true" />
                                    Premium
                                </span>
                            )}
                            {user.location && (
                                <span className="profile-meta-badge inline-flex min-h-8 max-w-full items-center rounded-full border border-blue-100 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm">
                                    <FaMapMarkerAlt className="inline-block mr-1" aria-hidden="true" />
                                    <span className="truncate">{user.location}</span>
                                </span>
                            )}
                            <span className="profile-meta-badge inline-flex min-h-8 items-center rounded-full border border-blue-100 bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-sm">
                                Member since {user.createdAt
                                    ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
                                    : 'recently'}
                            </span>
                        </div>
                    </div>
                </div>
            </section>

            {/* Alerts */}
            {success && (
                <div role="status" className="alert alert-success mb-4 animate-fade-in rounded-xl">
                    <FaCheckCircle className="w-5 h-5" />
                    <span>{success}</span>
                </div>
            )}
            {error && (
                <div role="alert" className="alert alert-error mb-4 animate-fade-in rounded-xl">
                    <span>{error}</span>
                    <button onClick={() => setError('')} className="btn-sm btn btn-ghost" aria-label="Dismiss error">
                        <FaTimes />
                    </button>
                </div>
            )}

            {/* Tabs */}
            <ProfileTabs tabs={tabs} active={activeTab} onChange={setActiveTab} />

            {/* Tab Content */}
            <div className="mt-5 sm:mt-6">
                {activeTab === 'overview' && (
                    <ProfileOverview user={user} stats={stats} />
                )}
                {activeTab === 'info' && (
                    <ProfileInfo user={user} onSave={handleProfileUpdate} />
                )}
                {activeTab === 'password' && (
                    <PasswordChange onSave={handlePasswordChange} />
                )}
                {activeTab === 'preferences' && (
                    <Preferences user={user} onSave={handleProfileUpdate} />
                )}
                {activeTab === 'danger' && (
                    <DangerZone user={user} onDelete={handleDeleteAccount} />
                )}
            </div>
        </div>
    );
};

export default Profile;