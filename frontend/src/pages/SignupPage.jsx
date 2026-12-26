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
    validateSignup
} from "../features/auth/validators/auth.validator.js";

import LoadingState from "../components/common/LoadingState.jsx";

import {
    getErrorMessage
} from "../utils/error.js";

const SignupPage = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const {
        signup,
        isAuthenticated,
        loading
    } = useAuth();

    const [values, setValues] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: ""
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
            validateSignup(values);

        setErrors(validationErrors);

        if (Object.keys(validationErrors).length) {
            return;
        }

        setSubmitting(true);
        setServerError("");

        try {
            const user = await signup({
                name: values.name.trim(),
                email: values.email.trim().toLowerCase(),
                password: values.password
            });

            toast.success(
                `Welcome to Krikbuzz, ${user.name}!`
            );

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
            title="Join the game"
            description="Create your account and become part of the cricket community."
        >
            <form
                onSubmit={handleSubmit}
                noValidate
                className="space-y-4"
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
                    label="Full name"
                    name="name"
                    value={values.name}
                    onChange={handleChange}
                    error={errors.name}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    disabled={submitting}
                />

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
                    placeholder="Minimum 8 characters"
                    autoComplete="new-password"
                    disabled={submitting}
                />

                <FormInput
                    label="Confirm password"
                    name="confirmPassword"
                    type="password"
                    value={values.confirmPassword}
                    onChange={handleChange}
                    error={errors.confirmPassword}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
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
                        ? "Creating account..."
                        : "Create account"}
                </button>
            </form>

            <p className="mt-6 text-center
                text-sm text-slate-500">

                Already registered?{" "}

                <Link
                    to="/login"
                    state={location.state}
                    className="font-semibold text-brand-700"
                >
                    Sign in
                </Link>
            </p>
        </AuthLayout>
    );
};

export default SignupPage;