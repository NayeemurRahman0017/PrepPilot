import type { ReactNode } from 'react';

interface ProfileTab {
    id: string;
    label: string;
    icon: ReactNode;
}

interface ProfileTabsProps {
    tabs: ProfileTab[];
    active: string;
    onChange: (id: string) => void;
}

const ProfileTabs = ({
    tabs,
    active,
    onChange,
}: ProfileTabsProps) => {
    return (
        <div className="profile-tabs-shell overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div
                className="flex overflow-x-auto"
                role="tablist"
                aria-label="Profile sections"
            >
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active === tab.id}
                        onClick={() => onChange(tab.id)}
                        className={`profile-tab-button group flex min-w-32 flex-1 shrink-0 items-center justify-center gap-2 border-b-2 px-4 py-3.5 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 sm:min-w-36 sm:px-5 sm:py-4 ${
                            active === tab.id
                                ? 'is-active border-blue-600 bg-blue-50/80 text-blue-700'
                                : 'border-transparent text-slate-600 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                    >
                        <span
                            className={`shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 ${
                                active === tab.id
                                    ? 'text-blue-600'
                                    : 'text-slate-400 group-hover:text-slate-600'
                            }`}
                            aria-hidden="true"
                        >
                            {tab.icon}
                        </span>

                        {tab.label}
                    </button>
                ))}
            </div>
        </div>
    );
};

export default ProfileTabs;