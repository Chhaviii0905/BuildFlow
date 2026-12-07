
import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";

import AuthLayout from "../../layouts/AuthLayout";
import FormInput from "../../components/forms/FormInput";

import {
  registerSchema,
  type RegisterFormData
} from "./registerSchema";

import { registerUser } from "../../services/authService";
import type { ApiResponse } from "../../types/api";

import "./RegisterPage.css";

function RegisterPage() {
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema)
  });

  const onSubmit = async (data: RegisterFormData) => {
    setSuccessMessage("");
    setErrorMessage("");

    try {
      const response = await registerUser(data);

      if (response.success) {
        setSuccessMessage(response.message);
      } else {
        setErrorMessage(response.message);
      }
    } catch (error: unknown) {
      if (axios.isAxiosError<ApiResponse<unknown>>(error)) {
        setErrorMessage(
          error.response?.data?.message ??
          "Unable to connect to the server. Please try again."
        );
      } else {
        setErrorMessage("Something went wrong. Please try again.");
      }
    }
  };

  return (
    <AuthLayout>
      <div className="register-header">
        <h2>Create your account</h2>
        <p>Start managing your projects with BuildFlow.</p>
      </div>

      {successMessage && (
        <div className="success-message" role="status">
          {successMessage}
        </div>
      )}

      {errorMessage && (
        <div className="error-message" role="alert">
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)}>
        <FormInput
          label="Full Name"
          placeholder="Enter your full name"
          registration={register("fullName")}
          error={errors.fullName?.message}
        />

        <FormInput
          label="Email Address"
          type="email"
          placeholder="Enter your email"
          registration={register("email")}
          error={errors.email?.message}
        />

        <FormInput
          label="Password"
          type="password"
          placeholder="Create a password"
          registration={register("password")}
          error={errors.password?.message}
        />

        <button
          type="submit"
          className="register-button"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Creating account..." : "Create Account"}
        </button>
      </form>

      <div className="register-footer">
        Already have an account?
        {" "}
        <Link to="/login">Sign in</Link>
      </div>
    </AuthLayout>
  );
}

export default RegisterPage;
