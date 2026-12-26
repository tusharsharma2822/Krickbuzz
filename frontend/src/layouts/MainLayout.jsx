import { Outlet } from "react-router-dom";

import Header from "../components/navigation/Header.jsx";
import Footer from "../components/navigation/Footer.jsx";
import MobileNavigation from "../components/navigation/MobileNavigation.jsx";

const MainLayout = () => {
    return (
        <div className="flex min-h-screen flex-col
            pb-[calc(4rem+env(safe-area-inset-bottom))]
            md:pb-0">

            <Header />

            <div className="bg-[#20252a] text-white">
                <div className="mx-auto flex max-w-7xl
                    items-center justify-between
                    gap-3 px-4 py-3 text-xs">

                    <span className="font-semibold">
                        MATCH CENTRE
                    </span>

                    <span className="text-slate-300">
                        Live Cricket
                    </span>
                </div>
            </div>

            <main className="mx-auto w-full max-w-7xl
                flex-1 px-3 py-5 sm:px-4">

                <Outlet />
            </main>

            <Footer />

            <MobileNavigation />
        </div>
    );
};

export default MainLayout;