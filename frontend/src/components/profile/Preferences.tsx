import { useState } from 'react';
import {
    FaBell,
    FaCheckCircle,
    FaEnvelope,
    FaGlobe,
    FaNewspaper,
} from 'react-icons/fa';

interface UserPreferences {
    emailNotifications?: boolean;
    jobAlerts?: boolean;
    weeklyDigest?: boolean;
    publicProfile?: boolean;
}

interface User {
    preferences?: UserPreferences;
}

interface PreferencesState {
    emailNotifications: boolean;
    jobAlerts: boolean;
    weeklyDigest: boolean;
    publicProfile: boolean;
}

interface PreferencesProps {
    user: User;
    onSave: (data: { preferences: PreferencesState }) => Promise<void>;
}

type PreferenceKey = keyof PreferencesState;

const Preferences = ({ user, onSave }: PreferencesProps) => {
    const [prefs, setPrefs] = useState<PreferencesState>({
        emailNotifications: user.preferences?.emailNotifications ?? true,
        jobAlerts: user.preferences?.jobAlerts ?? true,
        weeklyDigest: user.preferences?.weeklyDigest ?? false,
        publicProfile: user.preferences?.publicProfile ?? false,
    });

    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    const handleToggle = async (key: PreferenceKey) => {
        const newPrefs = { ...prefs, [key]: !prefs[key] };

        setPrefs(newPrefs);
        setSaving(true);

        try {
            await onSave({ preferences: newPrefs });

            setSaved(true);
            setTimeout(() => setSaved(false), 2000);
        } catch {
            setPrefs(prefs);
        } finally {
            setSaving(false);
        }
    };

    const preferences = [
        {
            key: 'emailNotifications',
            title: 'Email Notifications',
            description: 'Receive important updates about your account',
            icon: FaEnvelope,
        },
        {
            key: 'jobAlerts',
            title: 'Job Alerts',
            description: 'Get notified when new matching jobs are posted',
            icon: FaBell,
        },
        {
            key: 'weeklyDigest',
            title: 'Weekly Digest',
            description: 'Receive a weekly summary of your activity',
            icon: FaNewspaper,
        },
        {
            key: 'publicProfile',
            title: 'Public Profile',
            description: 'Allow employers to view your profile',
            icon: FaGlobe,
        },
    ];

    return (
        <div className="max-w-2xl animate-fade-in">
            <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900">Preferences</h2>
                        <p className="text-sm text-gray-500">Manage your notification settings</p>
                    </div>

                    {saved && (
                        <span className="flex items-center text-sm text-green-600 font-medium">
                            <FaCheckCircle className="mr-1" aria-hidden="true" />
                            Saved
                        </span>
                    )}
                </div>

                <div className="space-y-3">
                    {preferences.map((pref) => (
                        <div
                            key={pref.key}
                            className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                            <div className="flex items-start space-x-3">
                                <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center text-lg">
                                    <pref.icon aria-hidden="true" />
                                </div>

                                <div>
                                    <p className="font-medium text-gray-900">{pref.title}</p>
                                    <p className="text-xs text-gray-500 mt-0.5">{pref.description}</p>
                                </div>
                            </div>

                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={prefs[pref.key as PreferenceKey]}
                                    onChange={() => handleToggle(pref.key as PreferenceKey)}
                                    disabled={saving}
                                    className="sr-only peer"
                                />

                                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600">
                                </div>
                            </label>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default Preferences;