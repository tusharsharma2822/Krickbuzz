import { Inbox } from "lucide-react";

const EmptyState = ({
    title = "Nothing to display",
    description = "Data will appear here when available."
}) => {
    return (
        <div className="flex flex-col items-center
            justify-center gap-2 p-6 text-center">

            <Inbox
                size={30}
                className="text-slate-400"
            />

            <h3 className="text-sm font-semibold">
                {title}
            </h3>

            <p className="text-xs leading-relaxed
                text-slate-500">

                {description}
            </p>
        </div>
    );
};

export default EmptyState;