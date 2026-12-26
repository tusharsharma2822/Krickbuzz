import { LoaderCircle } from "lucide-react";

const LoadingState = ({
    message = "Loading..."
}) => {
    return (
        <div
            role="status"
            className="flex min-h-32 flex-col items-center
                justify-center gap-3 p-6 text-slate-500"
        >
            <LoaderCircle
                size={26}
                className="animate-spin text-brand-600
                    motion-reduce:animate-none"
            />

            <p className="text-sm">
                {message}
            </p>
        </div>
    );
};

export default LoadingState;