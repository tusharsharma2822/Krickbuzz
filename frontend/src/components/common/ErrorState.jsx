import { AlertCircle, RefreshCw } from "lucide-react";

const ErrorState = ({
    message = "Something went wrong.",
    onRetry
}) => {
    return (
        <div
            role="alert"
            className="flex flex-col items-center
                gap-3 p-6 text-center"
        >
            <AlertCircle
                size={30}
                className="text-red-600"
            />

            <p className="text-sm text-slate-600">
                {message}
            </p>

            {onRetry && (
                <button
                    onClick={onRetry}
                    className="flex items-center gap-2
                        bg-brand-700 px-4 py-2
                        text-sm text-white"
                >
                    <RefreshCw size={16} />
                    Try Again
                </button>
            )}
        </div>
    );
};

export default ErrorState;