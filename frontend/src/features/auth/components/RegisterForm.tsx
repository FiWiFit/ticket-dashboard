import { useState } from "react";
import type { SubmitEvent } from "react";
import axios from "axios";

import type {
  RegisterFormData,
  RegisterFormErrors,
  RegisterRequest,
} from "../../../types/authTypes";

import type { ApiProblemDetail } from "../../../types/apiTypes";
import { validateRegistration } from "../utils/validateRegistration";
import { register } from "../api/authApi";

/**
 * Callback props allow the parent component to control
 * navigation without coupling this form to App.tsx.
 */
interface RegisterFormProps {
  onRegistrationSuccess: () => void;
  onBackToLogin: () => void;
}

/**
 * Handles external user registration.
 *
 * Responsibilities:
 * - Manage controlled form inputs.
 * - Validate registration details.
 * - Submit requests through the API layer.
 * - Handle loading and error states.
 * - Notify the parent following successful registration.
 *
 * Registration does not establish authentication.
 */
export function RegisterForm({
  onRegistrationSuccess,
  onBackToLogin,
}: RegisterFormProps) {
  // ==================================================
  // FORM STATE
  // ==================================================

  // confirmPassword is used exclusively for frontend
  // validation and is never included in the API request.
  const [formData, setFormData] = useState<RegisterFormData>({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  // Stores field-specific frontend and backend errors.
  const [errors, setErrors] = useState<RegisterFormErrors>({});

  // Prevents further interaction during an active request.
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Stores general errors unrelated to individual fields.
  const [submitError, setSubmitError] = useState("");

  // ==================================================
  // INPUT CHANGE HANDLER
  // ==================================================

  /**
   * keyof restricts the field argument to properties
   * defined in RegisterFormData.
   */
  function handleChange(field: keyof RegisterFormData, value: string) {
    // Preserve existing values while updating one field.
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));

    // Clear errors associated with the edited field.
    // Password confirmation also depends on the password.
    setErrors((previous) => ({
      ...previous,
      [field]: undefined,
      ...(field === "password" ? { confirmPassword: undefined } : {}),
    }));

    setSubmitError("");
  }

  // ==================================================
  // FORM SUBMISSION
  // ==================================================

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    // Prevent native browser submission and page reload.
    event.preventDefault();

    // Guard against repeated submissions.
    if (isSubmitting) {
      return;
    }

    setSubmitError("");

    // --------------------------------------------------
    // Frontend validation
    // --------------------------------------------------

    // Delegate validation to a reusable utility.
    const validationErrors = validateRegistration(formData);

    setErrors(validationErrors);

    // Frontend validation improves user experience.
    // Backend validation remains authoritative.
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    // --------------------------------------------------
    // Construct the API request
    // --------------------------------------------------

    // Explicitly select the fields expected by the backend.
    //
    // Exclude confirmPassword because it is frontend-only.
    // Exclude role because the backend assigns EXTERNAL.
    // Preserve the password exactly as entered.
    const request: RegisterRequest = {
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      password: formData.password,
    };

    setIsSubmitting(true);

    try {
      // The API layer handles CSRF token retrieval,
      // request headers and endpoint communication.
      await register(request);
    } catch (error) {
      // ------------------------------------------------
      // API error handling
      // ------------------------------------------------

      // Narrow the caught error before accessing Axios
      // response properties.
      //
      // ApiProblemDetail provides compile-time typing,
      // not runtime response validation.
      if (axios.isAxiosError<ApiProblemDetail>(error)) {
        const status = error.response?.status;
        const problem = error.response?.data;

        if (status === 409) {
          // Conflict: the email is already registered.
          setErrors({
            email: "Email already registered",
          });
        } else if (status === 400) {
          // Bad Request: backend validation failed.
          if (problem?.errors) {
            setErrors(problem.errors);
          } else {
            setSubmitError(problem?.detail || "Invalid registration details");
          }
        } else if (status === 403) {
          // Possible CSRF or other security failure.
          setSubmitError("Security validation failed. Please try again.");
        } else if (!error.response) {
          // No HTTP response was received.
          // Possible network, backend or CORS failure.
          setSubmitError("Unable to connect to the server. Please try again.");
        } else {
          // Avoid exposing unexpected server details.
          setSubmitError("Registration failed. Please try again later.");
        }
      } else {
        setSubmitError("An unexpected error occurred.");
      }

      // Stop execution so failed requests cannot trigger
      // successful registration navigation.
      return;
    } finally {
      // Reset loading state regardless of the outcome.
      // finally executes even when catch returns.
      setIsSubmitting(false);
    }

    // --------------------------------------------------
    // Successful registration
    // --------------------------------------------------

    // Execution reaches this point only if the API
    // request completed successfully.
    //
    // Notify the parent component, which will unmount
    // this form and display the login screen.
    //
    // No authentication state is modified here.
    onRegistrationSuccess();
  }

  // ==================================================
  // FORM RENDERING
  // ==================================================

  // noValidate disables native browser validation so
  // our custom validation utility controls feedback.
  //
  // Inputs and navigation are disabled during submission.
  return (
    <form onSubmit={handleSubmit} noValidate>
      <h2>Create an account</h2>

      {/* First name */}
      <div>
        <label htmlFor="firstName">First name</label>

        <input
          id="firstName"
          type="text"
          autoComplete="given-name"
          value={formData.firstName}
          disabled={isSubmitting}
          onChange={(event) => handleChange("firstName", event.target.value)}
          aria-invalid={Boolean(errors.firstName)}
          aria-describedby={errors.firstName ? "firstName-error" : undefined}
        />

        {errors.firstName && (
          <p id="firstName-error" role="alert">
            {errors.firstName}
          </p>
        )}
      </div>

      {/* Last name */}
      <div>
        <label htmlFor="lastName">Last name</label>

        <input
          id="lastName"
          type="text"
          autoComplete="family-name"
          value={formData.lastName}
          disabled={isSubmitting}
          onChange={(event) => handleChange("lastName", event.target.value)}
          aria-invalid={Boolean(errors.lastName)}
          aria-describedby={errors.lastName ? "lastName-error" : undefined}
        />

        {errors.lastName && (
          <p id="lastName-error" role="alert">
            {errors.lastName}
          </p>
        )}
      </div>

      {/* Email */}
      <div>
        <label htmlFor="email">Email</label>

        <input
          id="email"
          type="email"
          autoComplete="email"
          value={formData.email}
          disabled={isSubmitting}
          onChange={(event) => handleChange("email", event.target.value)}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "email-error" : undefined}
        />

        {errors.email && (
          <p id="email-error" role="alert">
            {errors.email}
          </p>
        )}
      </div>

      {/* Password */}
      <div>
        <label htmlFor="password">Password</label>

        <input
          id="password"
          type="password"
          autoComplete="new-password"
          value={formData.password}
          disabled={isSubmitting}
          onChange={(event) => handleChange("password", event.target.value)}
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? "password-error" : undefined}
        />

        {errors.password && (
          <p id="password-error" role="alert">
            {errors.password}
          </p>
        )}
      </div>

      {/* Password confirmation — frontend only */}
      <div>
        <label htmlFor="confirmPassword">Confirm password</label>

        <input
          id="confirmPassword"
          type="password"
          autoComplete="new-password"
          value={formData.confirmPassword}
          disabled={isSubmitting}
          onChange={(event) =>
            handleChange("confirmPassword", event.target.value)
          }
          aria-invalid={Boolean(errors.confirmPassword)}
          aria-describedby={
            errors.confirmPassword ? "confirmPassword-error" : undefined
          }
        />

        {errors.confirmPassword && (
          <p id="confirmPassword-error" role="alert">
            {errors.confirmPassword}
          </p>
        )}
      </div>

      {/* General submission error */}
      {submitError && <p role="alert">{submitError}</p>}

      {/* Disable submission during an active request.
          Database constraints remain responsible for
          guaranteeing uniqueness and data integrity. */}
      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Creating account..." : "Create account"}
      </button>

      {/* type="button" prevents this navigation button
          from triggering form submission.

          Disable navigation during submission to prevent
          the user leaving the form through this button
          while account creation is being processed. */}
      <button type="button" disabled={isSubmitting} onClick={onBackToLogin}>
        Back to login
      </button>
    </form>
  );
}
