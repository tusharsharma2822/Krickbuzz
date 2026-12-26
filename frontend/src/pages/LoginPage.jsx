import { Link } from "react-router-dom";

import Section from "../components/common/Section.jsx";

const LoginPage = () => {
    return (
        <div className="mx-auto max-w-md py-8">

            <Section title="Sign in to Krikbuzz">

                <p className="text-sm text-slate-600">
                    Authentication will be available
                    after account integration.
                </p>

                <Link
                    to="/"
                    className="mt-5 inline-block
                        bg-brand-700 px-4 py-2
                        text-sm text-white"
                >
                    Back to Live Scores
                </Link>
            </Section>
        </div>
    );
};

export default LoginPage;