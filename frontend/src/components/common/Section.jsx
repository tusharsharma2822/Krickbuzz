const Section = ({
    title,
    action,
    children,
    className = ""
}) => {
    return (
        <section
            className={`min-w-0 border border-slate-200
                bg-white ${className}`}
        >
            {title && (
                <div className="flex items-center
                    justify-between gap-3 border-b
                    border-slate-200 px-4 py-3">

                    <h2 className="font-bold text-slate-800">
                        {title}
                    </h2>

                    {action}
                </div>
            )}

            <div className="p-4">
                {children}
            </div>
        </section>
    );
};

export default Section;