import { useState } from "react";

import {
    Eye,
    EyeOff
} from "lucide-react";

const FormInput = ({
    label,
    name,
    type = "text",
    value,
    onChange,
    error,
    placeholder,
    autoComplete,
    disabled = false
}) => {
    const [visible, setVisible] = useState(false);

    const isPassword = type === "password";

    const inputType =
        isPassword && visible ? "text" : type;

    return (
        <div>
            <label
                htmlFor={name}
                className="mb-2 block text-sm
                    font-semibold text-slate-700"
            >
                {label}
            </label>

            <div className="relative">

                <input
                    id={name}
                    name={name}
                    type={inputType}
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    disabled={disabled}
                    required
                    aria-invalid={Boolean(error)}
                    aria-describedby={
                        error ? `${name}-error` : undefined
                    }
                    className={`w-full border
                        bg-white px-3 py-3 text-sm
                        ${isPassword ? "pr-12" : ""}
                        ${
                            error
                                ? "border-red-500"
                                : "border-slate-300"
                        }`}
                />

                {isPassword && (
                    <button
                        type="button"
                        aria-label={
                            visible
                                ? `Hide ${label.toLowerCase()}`
                                : `Show ${label.toLowerCase()}`
                        }
                        onClick={() =>
                            setVisible(previous => !previous)
                        }
                        className="absolute inset-y-0
                            right-0 flex items-center
                            px-3 text-slate-500"
                    >
                        {visible
                            ? <EyeOff size={18} />
                            : <Eye size={18} />}
                    </button>
                )}
            </div>

            {error && (
                <p
                    id={`${name}-error`}
                    className="mt-1 text-xs text-red-600"
                >
                    {error}
                </p>
            )}
        </div>
    );
};

export default FormInput;