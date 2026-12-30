
"use client";

import { useState } from "react";

type PasswordInputProps = {
  name: string;
  label?: string;
  autoComplete?: string;
  required?: boolean;
  disabled?: boolean;
  minLength?: number;
  maxLength?: number;
  placeholder?: string;
};

export default function PasswordInput({
  name,
  label,
  autoComplete = "current-password",
  required = true,
  disabled = false,
  minLength = 10,
  maxLength = 128,
  placeholder = "Enter password",
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={name} className="label">
          {label}
        </label>
      )}

      <div className="relative">
        <input
          id={name}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          minLength={minLength}
          maxLength={maxLength}
          placeholder={placeholder}
          className="field pr-20"
        />

        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          disabled={disabled}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-teal-700 hover:text-teal-900 disabled:opacity-50"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}
