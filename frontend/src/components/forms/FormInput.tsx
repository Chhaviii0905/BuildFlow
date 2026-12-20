
import { useId, useState } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { Eye, EyeOff } from "lucide-react";

import "./FormInput.css";

interface FormInputProps {
    label: string;
    type?: string;
    placeholder: string;
    registration: UseFormRegisterReturn;
    error?: string;
}

function FormInput({
    label,
    type = "text",
    placeholder,
    registration,
    error
}: FormInputProps) {
    const [showPassword, setShowPassword] = useState(false);
    const inputId = useId();

    const isPassword = type === "password";
    const inputType =
        isPassword && showPassword ? "text" : type;

    return (
        <div className="form-group">
            <label htmlFor={inputId}>
                {label}
            </label>

            <div className={`form-input-wrapper ${error ? "has-error" : ""}`}>
                <input
                    id={inputId}
                    type={inputType}
                    placeholder={placeholder}
                    aria-invalid={!!error}
                    aria-describedby={error ? `${inputId}-error` : undefined}
                    {...registration}
                />

                {isPassword && (
                    <button
                        type="button"
                        className="password-toggle"
                        onClick={() => setShowPassword(previous => !previous)}
                        aria-label={
                            showPassword ? "Hide password" : "Show password"
                        }
                    >
                        {showPassword ? (
                            <EyeOff size={18} />
                        ) : (
                            <Eye size={18} />
                        )}
                    </button>
                )}
            </div>

            {error && (
                <span
                    id={`${inputId}-error`}
                    className="form-error-text"
                    role="alert"
                >
                    {error}
                </span>
            )}
        </div>
    );
}

export default FormInput;
