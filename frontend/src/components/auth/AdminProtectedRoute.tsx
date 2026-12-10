import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../common/LoadingSpinner';

const AdminProtectedRoute = () => {
    const { user, loading: authLoading } = useAuth();

    if (authLoading) {
        return <LoadingSpinner fullScreen />;
    }

    if (user?.role !== 'admin' && user?.role !== 'superadmin') {
        return <Navigate to="/admin/login" replace />;
    }

    return <Outlet />;
};

export default AdminProtectedRoute;