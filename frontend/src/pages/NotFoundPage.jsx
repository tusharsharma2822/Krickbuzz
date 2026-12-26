import { Link } from "react-router-dom";

const NotFoundPage = () => {
    return (
        <main className="flex min-h-screen flex-col
            items-center justify-center bg-slate-50 p-6">

            <h1 className="text-7xl font-bold text-brand-600">
                404
            </h1>

            <p className="mt-4 text-xl font-semibold">
                Page not found
            </p>

            <Link
                to="/"
                className="mt-6 rounded-lg bg-brand-600
                    px-5 py-3 text-white"
            >
                Back to Home
            </Link>
        </main>
    );
};

export default NotFoundPage;