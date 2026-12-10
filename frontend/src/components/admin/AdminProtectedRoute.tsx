import { Navigate, Outlet } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../common/LoadingSpinner';

const AdminProtectedRoute = () => {
    const { admin, loading: adminLoading } = useAdmin();
    const { user, loading: authLoading } = useAuth();

    if (adminLoading) {
        return <LoadingSpinner fullScreen />;
    }

    if (admin) {
        return <Outlet />;
    }

    if (authLoading) {
        return <LoadingSpinner fullScreen />;
    }

    if (user?.role !== 'superadmin') {
        return <Navigate to="/admin/login" replace />;
    }

    return <Outlet />;
};

export default AdminProtectedRoute;