import { useState } from "react";

import {
    Link,
    Navigate,
    useLocation,
    useNavigate
} from "react-router-dom";

import { LoaderCircle } from "lucide-react";
import toast from "react-hot-toast";

import useAuth from "../hooks/useAuth.js";

import AuthLayout from "../features/auth/components/AuthLayout.jsx";
import FormInput from "../features/auth/components/FormInput.jsx";

import {
    validateLogin
} from "../features/auth/validators/auth.validator.js";

import LoadingState from "../components/common/LoadingState.jsx";

import {
    getErrorMessage
} from "../utils/error.js";

const LoginPage = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const {
        login,
        isAuthenticated,
        loading
    } = useAuth();

    const [values, setValues] = useState({
        email: "",
        password: ""
    });

    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);
    const [serverError, setServerError] = useState("");

    const requestedPath = location.state?.from;

    const redirectTo =
        typeof requestedPath === "string" &&
        requestedPath.startsWith("/") &&
        !requestedPath.startsWith("//") &&
        !requestedPath.includes("\\")
            ? requestedPath
            : "/";

    const handleChange = (event) => {
        const { name, value } = event.target;

        setValues(previous => ({
            ...previous,
            [name]: value
        }));

        setErrors(previous => ({
            ...previous,
            [name]: undefined
        }));

        setServerError("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (submitting) return;

        const validationErrors =
            validateLogin(values);

        setErrors(validationErrors);

        if (Object.keys(validationErrors).length) {
            return;
        }

        setSubmitting(true);
        setServerError("");

        try {
            const user = await login({
                email: values.email.trim().toLowerCase(),
                password: values.password
            });

            toast.success(`Welcome back, ${user.name}!`);

            navigate(redirectTo, { replace: true });
        } catch (error) {
            setServerError(getErrorMessage(error));
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <LoadingState message="Verifying session..." />
        );
    }

    if (isAuthenticated) {
        return <Navigate to={redirectTo} replace />;
    }

    return (
        <AuthLayout
            title="Welcome back"
            description="Sign in to your Krikbuzz account."
        >
            <form
                onSubmit={handleSubmit}
                noValidate
                className="space-y-5"
            >
                {serverError && (
                    <div
                        role="alert"
                        className="border border-red-200
                            bg-red-50 p-3 text-sm
                            text-red-700"
                    >
                        {serverError}
                    </div>
                )}

                <FormInput
                    label="Email address"
                    name="email"
                    type="email"
                    value={values.email}
                    onChange={handleChange}
                    error={errors.email}
                    placeholder="you@example.com"
                    autoComplete="email"
                    disabled={submitting}
                />

                <FormInput
                    label="Password"
                    name="password"
                    type="password"
                    value={values.password}
                    onChange={handleChange}
                    error={errors.password}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    disabled={submitting}
                />

                <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center
                        justify-center gap-2
                        bg-brand-700 px-4 py-3
                        font-semibold text-white
                        hover:bg-brand-900"
                >
                    {submitting && (
                        <LoaderCircle
                            size={18}
                            className="animate-spin"
                        />
                    )}

                    {submitting
                        ? "Signing in..."
                        : "Sign in"}
                </button>
            </form>

            <p className="mt-6 text-center
                text-sm text-slate-500">

                New to Krikbuzz?{" "}

                <Link
                    to="/signup"
                    state={location.state}
                    className="font-semibold text-brand-700"
                >
                    Create account
                </Link>
            </p>
        </AuthLayout>
    );
};

export default LoginPage;