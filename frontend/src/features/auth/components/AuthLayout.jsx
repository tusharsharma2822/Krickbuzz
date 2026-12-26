const AuthLayout = ({
    title,
    description,
    children
}) => {
    return (
        <div className="mx-auto w-full max-w-md
            py-6 sm:py-10">

            <section className="border
                border-slate-200 bg-white
                p-5 sm:p-8">

                <div className="mb-6">
                    <h1 className="text-2xl font-bold
                        text-slate-900">

                        {title}
                    </h1>

                    <p className="mt-2 text-sm
                        text-slate-500">

                        {description}
                    </p>
                </div>

                {children}
            </section>
        </div>
    );
};

export default AuthLayout;