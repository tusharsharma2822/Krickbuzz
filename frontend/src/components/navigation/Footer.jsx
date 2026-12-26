const Footer = () => {
    return (
        <footer className="mt-8 border-t
            border-slate-200 bg-white">

            <div className="mx-auto flex max-w-7xl
                flex-col gap-2 px-4 py-6
                text-xs text-slate-500
                sm:flex-row sm:justify-between">

                <p>
                    © {new Date().getFullYear()} Krikbuzz Live
                </p>

                <p>
                    Simulated cricket matches and fan engagement.
                </p>
            </div>
        </footer>
    );
};

export default Footer;