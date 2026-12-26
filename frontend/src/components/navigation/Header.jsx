import { Link, NavLink } from "react-router-dom";
import { UserRound } from "lucide-react";

const navigation = [
    { label: "Live Scores", path: "/" },
    { label: "Predictions", path: "/predictions" },
    { label: "Leaderboard", path: "/leaderboard" },
    { label: "Fan Zone", path: "/fan-zone" }
];

const Header = () => {
    return (
        <header className="bg-brand-700 text-white">

            <div className="mx-auto flex max-w-7xl
                items-center justify-between
                gap-4 px-4 py-4">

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
                    {navigation.map((item) => (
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

                <Link
                    to="/login"
                    className="flex items-center gap-2
                        border border-white/40
                        px-3 py-2 text-sm
                        hover:bg-white/10"
                >
                    <UserRound size={17} />

                    <span>Sign in</span>
                </Link>
            </div>
        </header>
    );
};

export default Header;