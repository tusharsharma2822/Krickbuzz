import {
    Navigate,
    Outlet,
    useLocation
} from "react-router-dom";

import useAuth from "../../../hooks/useAuth.js";

import LoadingState from "../../../components/common/LoadingState.jsx";
import ErrorState from "../../../components/common/ErrorState.jsx";

const ProtectedRoute = ({
    allowedRoles,
    children
}) => {
    const location = useLocation();

    const {
        user,
        loading,
        sessionError,
        retrySession
    } = useAuth();

    if (loading) {
        return (
            <LoadingState
                message="Verifying your session..."
            />
        );
    }

    if (sessionError) {
        return (
            <ErrorState
                message={sessionError}
                onRetry={retrySession}
            />
        );
    }

    if (!user) {
        return (
            <Navigate
                to="/login"
                replace
                state={{
                    from:
                        location.pathname +
                        location.search
                }}
            />
        );
    }

    if (
        allowedRoles &&
        !allowedRoles.includes(user.role)
    ) {
        return (
            <ErrorState
                message="You do not have permission to access this page."
            />
        );
    }

    return children || <Outlet />;
};

export default ProtectedRoute;