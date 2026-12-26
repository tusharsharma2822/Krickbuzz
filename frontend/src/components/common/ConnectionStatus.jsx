import {
    Wifi,
    WifiOff,
    LoaderCircle,
    RefreshCw
} from "lucide-react";

import {
    CONNECTION_STATUS
} from "../../services/websocket.service.js";

const configurations = {
    [CONNECTION_STATUS.IDLE]: {
        label: "Waiting",
        Icon: WifiOff,
        className: "bg-slate-100 text-slate-600",
        animated: false
    },

    [CONNECTION_STATUS.CONNECTING]: {
        label: "Connecting",
        Icon: LoaderCircle,
        className: "bg-blue-50 text-blue-700",
        animated: true
    },

    [CONNECTION_STATUS.SYNCHRONIZING]: {
        label: "Synchronizing",
        Icon: RefreshCw,
        className: "bg-blue-50 text-blue-700",
        animated: true
    },

    [CONNECTION_STATUS.CONNECTED]: {
        label: "Live updates",
        Icon: Wifi,
        className: "bg-green-50 text-green-700",
        animated: false
    },

    [CONNECTION_STATUS.RECONNECTING]: {
        label: "Reconnecting",
        Icon: RefreshCw,
        className: "bg-amber-50 text-amber-700",
        animated: true
    },

    [CONNECTION_STATUS.DISCONNECTED]: {
        label: "Disconnected",
        Icon: WifiOff,
        className: "bg-red-50 text-red-700",
        animated: false
    }
};

const ConnectionStatus = ({ status }) => {
    const config =
        configurations[status] ||
        configurations[CONNECTION_STATUS.IDLE];

    const { Icon } = config;

    return (
        <div
            role="status"
            aria-live="polite"
            aria-label={`Connection: ${config.label}`}
            className={`inline-flex items-center
                gap-2 rounded-sm px-3 py-2
                text-xs font-semibold
                ${config.className}`}
        >
            <Icon
                size={14}
                aria-hidden="true"
                className={
                    config.animated
                        ? "animate-spin motion-reduce:animate-none"
                        : ""
                }
            />

            <span>{config.label}</span>
        </div>
    );
};

export default ConnectionStatus;