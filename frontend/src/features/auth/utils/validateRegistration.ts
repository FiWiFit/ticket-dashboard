import type {
  RegisterFormData,
  RegisterFormErrors,
} from "../../../types/authTypes";

/**
 * Frontend validation of registration form.
 * Validation permits registration request to backend if no errors.
 * @param data
 * @returns
 */
export function validateRegistration(
  data: RegisterFormData,
): RegisterFormErrors {
  const errors: RegisterFormErrors = {};

  if (!data.firstName.trim()) {
    errors.firstName = "First name is required";
  } else if (data.firstName.length > 100) {
    errors.firstName = "First name cannot exceed 100 characters";
  }

  if (!data.lastName.trim()) {
    errors.lastName = "Last name is required";
  } else if (data.lastName.length > 100) {
    errors.lastName = "Last name cannot exceed 100 characters";
  }

  if (!data.email.trim()) {
    errors.email = "Email is required";
  } else if (data.email.length > 255) {
    errors.email = "Email cannot exceed 255 characters";
  } else if (!/^[^\s@]+@[^\s@]+$/.test(data.email)) {
    errors.email = "Enter a valid email address";
  }

  if (!data.password.trim()) {
    errors.password = "Password is required";
  } else if (data.password.length < 12) {
    errors.password = "Password must contain at least 12 characters";
  } else if (data.password.length > 72) {
    errors.password = "Password cannot exceed 72 characters";
  } else if (new TextEncoder().encode(data.password).length > 72) {
    errors.password = "Password exceeds the maximum byte length";
  }

  if (!data.confirmPassword) {
    errors.confirmPassword = "Please confirm your password";
  } else if (data.password !== data.confirmPassword) {
    errors.confirmPassword = "Passwords do not match";
  }

  return errors;
}
