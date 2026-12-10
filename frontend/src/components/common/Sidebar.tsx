import { Link, NavLink } from 'react-router-dom';
import {
    LuBell,
    LuBookmark,
    LuBriefcaseBusiness,
    LuCalendarDays,
    LuLayoutDashboard,
    LuClipboardCheck,
    LuFileText,
    LuLifeBuoy,
    LuMap,
    LuMessageSquareText,
    LuUserRound
} from 'react-icons/lu';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../utils/roles';

const navigation = [
    {
        label: 'Workspace',
        items: [
            { to: '/dashboard', label: 'Overview', icon: LuLayoutDashboard, end: true },
            { to: '/resume', label: 'Resume studio', icon: LuFileText },
            { to: '/interview', label: 'Interview practice', icon: LuMessageSquareText },
            { to: '/roadmap', label: 'Career roadmap', icon: LuMap },
            { to: '/aptitude', label: 'Assessments', icon: LuClipboardCheck },
            { to: '/support', label: 'Support', icon: LuLifeBuoy },
        ],
    },
    {
        label: 'Career',
        items: [
            { to: '/jobs', label: 'Explore jobs', icon: LuBriefcaseBusiness },
            { to: '/saved-jobs', label: 'Saved jobs', icon: LuBookmark },
        ],
    },
    {
        label: 'Recruitment',
        items: [
            { to: '/notifications', label: 'Notifications', icon: LuBell },
            { to: '/interviews', label: 'Interviews', icon: LuCalendarDays },
        ],
    },
];

const Sidebar = () => {
    const { user } = useAuth();

    return (
        <aside className="hidden lg:sticky lg:top-16 lg:flex lg:h-[calc(100dvh-64px)] lg:min-h-0 lg:flex-[0_0_248px] lg:flex-col lg:justify-between lg:overflow-y-auto lg:overscroll-contain lg:border-r lg:border-base-300 lg:bg-base-100 lg:px-4 lg:pb-[18px] lg:pt-7" aria-label="Main navigation">
            <div className="grid flex-[0_0_auto] content-start gap-[30px]">
                {navigation.map((group) => (
                    <section className="grid gap-1" key={group.label}>
                        <p className="mb-[5px] px-3 text-[.68rem] font-bold uppercase tracking-[.12em] text-[var(--text-muted)]">{group.label}</p>
                        {group.items.map(({ to, label, icon: Icon, end }) => (
                            <NavLink
                                key={to}
                                to={to}
                                end={end}
                                className={({ isActive }) => `group flex min-h-[42px] items-center gap-[11px] rounded-[10px] px-3 text-[.86rem] no-underline transition-[color,background,transform] duration-[180ms] ${isActive ? 'is-active bg-[var(--brand-light)] font-semibold text-[var(--brand-primary)]' : 'font-medium text-[var(--text-secondary)] hover:bg-base-300 hover:text-base-content'}`}
                            >
                                <Icon className="size-[17px] text-[var(--text-muted)] group-hover:text-[var(--brand-primary)] group-[.is-active]:text-[var(--brand-primary)]" aria-hidden="true" />
                                <span>{label}</span>
                            </NavLink>
                        ))}
                    </section>
                ))}
                <section className="grid gap-1">
                    <p className="mb-[5px] px-3 text-[.68rem] font-bold uppercase tracking-[.12em] text-[var(--text-muted)]">Applications</p>
                    <NavLink
                        to="/applications"
                        className={({ isActive }) => `group flex min-h-[42px] items-center gap-[11px] rounded-[10px] px-3 text-[.86rem] no-underline transition-[color,background,transform] duration-[180ms] ${isActive ? 'is-active bg-[var(--brand-light)] font-semibold text-[var(--brand-primary)]' : 'font-medium text-[var(--text-secondary)] hover:bg-base-300 hover:text-base-content'}`}
                    >
                        <LuClipboardCheck className="size-[17px] text-[var(--text-muted)] group-hover:text-[var(--brand-primary)] group-[.is-active]:text-[var(--brand-primary)]" aria-hidden="true" />
                        <span>Application tracker</span>
                    </NavLink>
                    {can(user, 'job:create') && (
                        <NavLink
                            to="/jobs/create"
                            className={({ isActive }) => `group flex min-h-[42px] items-center gap-[11px] rounded-[10px] px-3 text-[.86rem] no-underline transition-[color,background,transform] duration-[180ms] ${isActive ? 'is-active bg-[var(--brand-light)] font-semibold text-[var(--brand-primary)]' : 'font-medium text-[var(--text-secondary)] hover:bg-base-300 hover:text-base-content'}`}
                        >
                            <LuBriefcaseBusiness className="size-[17px] text-[var(--text-muted)] group-hover:text-[var(--brand-primary)] group-[.is-active]:text-[var(--brand-primary)]" aria-hidden="true" />
                            <span>Post a job</span>
                        </NavLink>
                    )}
                </section>
            </div>

            <Link to="/profile" className="mt-[5px] flex flex-[0_0_auto] items-center gap-[11px] rounded-[13px] border border-base-300 px-[10px] py-3 text-base-content no-underline transition-[border-color,box-shadow] hover:border-blue-300 hover:shadow-sm">
                <span className="grid size-9 flex-[0_0_36px] place-items-center overflow-hidden rounded-full bg-gradient-to-br from-blue-400 to-blue-600 text-[.9rem] font-bold text-white" aria-hidden="true">
                    {user?.profileImage && user.profileImage !== 'default-avatar.png' ? (
                        <img src={user.profileImage} alt="" />
                    ) : (
                        user?.name?.charAt(0).toUpperCase() || <LuUserRound />
                    )}
                </span>
                <span className="grid min-w-0 gap-[3px]">
                    <span className="overflow-hidden text-ellipsis whitespace-nowrap text-[.8rem] font-semibold">{user?.name || 'Your profile'}</span>
                    <small className="text-[.7rem] text-[var(--text-muted)]">Manage your account</small>
                </span>
            </Link>
        </aside>
    );
};

export default Sidebar;