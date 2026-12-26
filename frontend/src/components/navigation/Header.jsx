import { useState } from "react";

import {
    Link,
    NavLink,
    useNavigate
} from "react-router-dom";

import {
    UserRound,
    LogOut,
    ChevronDown
} from "lucide-react";

import toast from "react-hot-toast";

import useAuth from "../../hooks/useAuth.js";

const navigation = [
    { label: "Live Scores", path: "/" },
    { label: "Predictions", path: "/predictions" },
    { label: "Leaderboard", path: "/leaderboard" },
    { label: "Fan Zone", path: "/fan-zone" }
];

const Header = () => {
    const navigate = useNavigate();

    const {
        user,
        loading,
        sessionError,
        retrySession,
        logout
    } = useAuth();

    const [menuOpen, setMenuOpen] = useState(false);

    const handleLogout = () => {
        logout();
        setMenuOpen(false);

        toast.success("Signed out successfully.");

        navigate("/", { replace: true });
    };

    return (
        <header className="bg-brand-700 text-white">

            <div className="mx-auto flex max-w-7xl
                items-center justify-between
                gap-3 px-4 py-4">

                <Link
                    to="/"
                    aria-label="Krikbuzz Live home"
                    className="shrink-0"
                >
                    <span className="text-3xl font-black
                        italic tracking-tighter">

                        krikbuzz
                    </span>

                    <span className="ml-1 text-xs
                        font-bold tracking-wider">

                        LIVE
                    </span>
                </Link>

                <nav
                    aria-label="Main navigation"
                    className="hidden items-center
                        gap-6 md:flex"
                >
                    {navigation.map(item => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === "/"}
                            className={({ isActive }) =>
                                `text-sm font-medium
                                hover:text-white ${
                                    isActive
                                        ? "text-white underline underline-offset-8"
                                        : "text-emerald-100"
                                }`
                            }
                        >
                            {item.label}
                        </NavLink>
                    ))}
                </nav>

                {loading ? (
                    <span className="text-xs
                        text-emerald-100">

                        Checking session...
                    </span>
                ) : user ? (
                    <div
                        className="relative min-w-0"
                        onKeyDown={event => {
                            if (event.key === "Escape") {
                                setMenuOpen(false);
                            }
                        }}
                    >
                        <button
                            type="button"
                            aria-label="Account menu"
                            aria-expanded={menuOpen}
                            aria-controls="account-panel"
                            onClick={() =>
                                setMenuOpen(previous => !previous)
                            }
                            className="flex max-w-40
                                items-center gap-2
                                border border-white/40
                                px-2 py-2 text-sm"
                        >
                            <span className="flex h-7 w-7
                                shrink-0 items-center
                                justify-center rounded-full
                                bg-white text-xs
                                font-bold text-brand-700">

                                {user.name?.charAt(0)
                                    .toUpperCase() || "U"}
                            </span>

                            <span className="hidden truncate
                                sm:block">

                                {user.name}
                            </span>

                            <ChevronDown size={15} />
                        </button>

                        {menuOpen && (
                            <div
                                id="account-panel"
                                className="absolute right-0
                                    top-full z-[60] mt-2
                                    w-56 border border-slate-200
                                    bg-white text-slate-800
                                    shadow-md"
                            >
                                <div className="border-b
                                    border-slate-200 p-4">

                                    <p className="truncate
                                        text-sm font-bold">

                                        {user.name}
                                    </p>

                                    <p className="mt-1
                                        break-all text-xs
                                        text-slate-500">

                                        {user.email}
                                    </p>

                                    <p className="mt-2
                                        text-xs capitalize
                                        text-brand-700">

                                        {user.role} account
                                    </p>
                                </div>

                                <button
                                    onClick={handleLogout}
                                    className="flex w-full
                                        items-center gap-2
                                        px-4 py-3 text-sm
                                        text-red-600
                                        hover:bg-red-50"
                                >
                                    <LogOut size={16} />

                                    Sign out
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="flex items-center gap-2">

                        {sessionError && (
                            <button
                                onClick={retrySession}
                                className="text-xs underline"
                            >
                                Retry session
                            </button>
                        )}

                        <Link
                            to="/login"
                            className="flex items-center
                                gap-2 border border-white/40
                                px-3 py-2 text-sm
                                hover:bg-white/10"
                        >
                            <UserRound size={17} />

                            <span>Sign in</span>
                        </Link>
                    </div>
                )}
            </div>
        </header>
    );
};

export default Header;