
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import { useState } from "react";

import AuthLayout from "../../layouts/AuthLayout";
import FormInput from "../../components/forms/FormInput";
import Button from "../../components/common/Button";

import { loginSchema, type LoginFormData } from "./loginSchema";
import { useAuth } from "../../context/AuthContext";
import type { ApiResponse } from "../../types/api";

import "./AuthPage.css";

function LoginPage() {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [errorMessage, setErrorMessage] = useState("");

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting }
    } = useForm<LoginFormData>({
        resolver: zodResolver(loginSchema)
    });

    const onSubmit = async (data: LoginFormData) => {
        setErrorMessage("");

        try {
            await login(data);

            navigate("/dashboard", { replace: true });
        } catch (error: unknown) {
            if (axios.isAxiosError<ApiResponse<unknown>>(error)) {
                setErrorMessage(
                    error.response?.data?.message ??
                    "Unable to connect to the server. Please try again."
                );
            } else if (error instanceof Error) {
                setErrorMessage(error.message);
            } else {
                setErrorMessage("Something went wrong. Please try again.");
            }
        }
    };

    return (
        <AuthLayout>
            <div className="auth-form-header">
                <span className="auth-form-eyebrow">
                    YOUR WORKSPACE AWAITS
                </span>

                <h2>Welcome back</h2>

                <p>
                    Sign in to pick up right where you left off.
                </p>
            </div>

            {errorMessage && (
                <div className="error-message" role="alert">
                    {errorMessage}
                </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)}>
                <FormInput
                    label="Email Address"
                    type="email"
                    placeholder="you@example.com"
                    registration={register("email")}
                    error={errors.email?.message}
                />

                <FormInput
                    label="Password"
                    type="password"
                    placeholder="Enter your password"
                    registration={register("password")}
                    error={errors.password?.message}
                />

                <Button
                    type="submit"
                    size="lg"
                    className="auth-submit-button"
                    disabled={isSubmitting}
                >
                    {isSubmitting ? "Signing in..." : "Sign In"}
                </Button>
            </form>

            <div className="auth-form-footer">
                Don't have an account?{" "}
                <Link to="/register">Create an account</Link>
            </div>
        </AuthLayout>
    );
}

export default LoginPage;
