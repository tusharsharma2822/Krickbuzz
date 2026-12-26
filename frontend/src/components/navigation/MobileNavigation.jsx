import { NavLink } from "react-router-dom";

import {
    Activity,
    Target,
    Trophy,
    MessageCircle
} from "lucide-react";

const navigation = [
    {
        label: "Live",
        path: "/",
        Icon: Activity
    },
    {
        label: "Predict",
        path: "/predictions",
        Icon: Target
    },
    {
        label: "Rankings",
        path: "/leaderboard",
        Icon: Trophy
    },
    {
        label: "Fan Zone",
        path: "/fan-zone",
        Icon: MessageCircle
    }
];

const MobileNavigation = () => {
    return (
        <nav
            aria-label="Mobile navigation"
            className="fixed inset-x-0 bottom-0 z-50
                grid grid-cols-4 border-t
                border-slate-200 bg-white
                pb-[env(safe-area-inset-bottom)]
                md:hidden"
        >
            {navigation.map(({ label, path, Icon }) => (
                <NavLink
                    key={path}
                    to={path}
                    end={path === "/"}
                    className={({ isActive }) =>
                        `flex min-h-16 flex-col
                        items-center justify-center
                        gap-1 text-xs ${
                            isActive
                                ? "font-bold text-brand-700"
                                : "text-slate-500"
                        }`
                    }
                >
                    <Icon size={21} />

                    <span>{label}</span>
                </NavLink>
            ))}
        </nav>
    );
};

export default MobileNavigation;