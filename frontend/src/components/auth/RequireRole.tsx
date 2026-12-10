import { Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuthContext as useAuth } from '../../context/AuthContext';
import { useAdmin } from '../../context/AdminContext';

interface RequireRoleProps {
    roles?: string[];
    permission?: string;
    children: ReactNode;
}

const RequireRole = ({
    roles = [],
    permission,
    children,
}: RequireRoleProps) => {
    const { user, loading: authLoading } = useAuth();
    const { admin, loading: adminLoading } = useAdmin();

    const actor = admin || user;

    if (authLoading || adminLoading) {
        return <div className="p-8 text-center">Loading...</div>;
    }

    if (!actor) {
        return <Navigate to="/admin/login" replace />;
    }

    if (
        ['Admin', 'superadmin'].includes(admin?.role || '') ||
        user?.role === 'superadmin'
    ) {
        return <>{children}</>;
    }

    if (roles.length > 0 && !roles.includes(actor.role || '')) {
        return (
            <div className="p-8 text-center">
                <h2 className="text-2xl font-bold text-red-600 mb-2">
                    Access Denied
                </h2>
                <p className="text-gray-600">
                    You don't have permission to access this page.
                </p>
            </div>
        );
    }

    const permissions = actor.permissions;
    if (
        permission &&
        (!Array.isArray(permissions) || !permissions.includes(permission))
    ) {
        return (
            <div className="p-8 text-center">
                <h2 className="text-2xl font-bold text-red-600 mb-2">
                    Access Denied
                </h2>
                <p className="text-gray-600">
                    You don't have the required permission.
                </p>
            </div>
        );
    }

    return <>{children}</>;
};

export default RequireRole;