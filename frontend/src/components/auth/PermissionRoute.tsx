import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../utils/roles';
import LoadingSpinner from '../common/LoadingSpinner';

interface PermissionRouteProps {
    permission: string;
    children: ReactNode;
}

const PermissionRoute = ({
    permission,
    children,
}: PermissionRouteProps) => {
    const { user, loading } = useAuth();

    if (loading) {
        return <LoadingSpinner fullScreen />;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (!can(user, permission)) {
        return <Navigate to="/dashboard" replace />;
    }

    return children;
};

export default PermissionRoute;