
import type { ButtonHTMLAttributes, ReactNode } from "react";
import "./Button.css";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: "primary" | "secondary" | "outline" | "danger" | "ghost";
    size?: "sm" | "md" | "lg";
    children: ReactNode;
}

function Button({
    variant = "primary",
    size = "md",
    children,
    className = "",
    ...props
}: ButtonProps) {
    return (
        <button
            className={`bf-button bf-button-${variant} bf-button-${size} ${className}`}
            {...props}
        >
            {children}
        </button>
    );
}

export default Button;
