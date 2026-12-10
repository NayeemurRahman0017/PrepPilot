import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { can } from '../../utils/roles';
import LoadingSpinner from '../common/LoadingSpinner';

const PermissionRoute = ({ permission, children }) => {
    const { user, loading } = useAuth();

    if (loading) return <LoadingSpinner fullScreen />;
    if (!user) return <Navigate to="/login" replace />;
    if (!can(user, permission)) return <Navigate to="/dashboard" replace />;

    return children;
};

export default PermissionRoute;