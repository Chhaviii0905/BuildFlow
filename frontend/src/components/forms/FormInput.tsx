
import type { UseFormRegisterReturn } from "react-hook-form";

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
  return (
    <div className="form-group">
      <label>{label}</label>

      <input
        type={type}
        placeholder={placeholder}
        {...registration}
      />

      {error && <span className="error-text">{error}</span>}
    </div>
  );
}

export default FormInput;
