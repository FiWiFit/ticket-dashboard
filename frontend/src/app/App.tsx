import { useState } from "react";

import LoginForm from "../features/auth/components/LoginForm";
import { RegisterForm } from "../features/auth/components/RegisterForm";
import { useAuth } from "../hooks/useAuth";
import ExternalDashboard from "../pages/external/ExternalDashboard";
import InternalDashboard from "../pages/internal/InternalDashboard";

// Restrict navigation to supported unauthenticated screens.
type AuthScreen = "login" | "register";

function App() {
  // Authentication and user identity are managed centrally
  // through the existing authentication context.
  const { user, isLoading, loginSuccess } = useAuth();

  // Screen selection is local UI state, not authentication.
  const [authScreen, setAuthScreen] = useState<AuthScreen>("login");

  // Store registration feedback in the parent component
  // so it survives the registration form being unmounted.
  const [registrationMessage, setRegistrationMessage] = useState("");

  // ==================================================
  // AUTHENTICATION SCREEN HANDLERS
  // ==================================================

  function showRegistration() {
    // Remove any confirmation from a previous registration.
    setRegistrationMessage("");
    setAuthScreen("register");
  }

  function showLogin() {
    // Manual navigation should not display a registration
    // success message because no success has occurred.
    setRegistrationMessage("");
    setAuthScreen("login");
  }

  function handleRegistrationSuccess() {
    // Registration creates an account but does not
    // establish an authenticated session.
    setRegistrationMessage("Account created successfully. Please log in.");

    setAuthScreen("login");
  }

  async function handleLoginSuccess() {
    // Preserve the existing authentication flow.
    // loginSuccess retrieves the authenticated user
    // and updates the central authentication state.
    await loginSuccess();

    // Remove registration feedback so it does not
    // reappear following a subsequent logout.
    setRegistrationMessage("");
  }

  // ==================================================
  // SESSION INITIALISATION
  // ==================================================

  // Prevent the login form briefly appearing while
  // checking whether an authenticated session exists.
  if (isLoading) {
    return <p>Checking session...</p>;
  }

  // ==================================================
  // UNAUTHENTICATED SCREENS
  // ==================================================

  if (!user) {
    if (authScreen === "register") {
      // Pass callbacks to the child component so it can
      // notify App without managing navigation itself.
      return (
        <RegisterForm
          onRegistrationSuccess={handleRegistrationSuccess}
          onBackToLogin={showLogin}
        />
      );
    }

    return (
      <>
        {/* Display confirmation only following successful
            registration. role="status" provides accessible
            status feedback. */}
        {registrationMessage && <p role="status">{registrationMessage}</p>}

        <LoginForm onLoginSuccess={handleLoginSuccess} />

        <button type="button" onClick={showRegistration}>
          Create an account
        </button>
      </>
    );
  }

  // ==================================================
  // AUTHENTICATED SCREENS
  // ==================================================

  // Role-based rendering controls the user interface.
  // Backend authorisation remains the security boundary.
  if (user.roles.includes("ROLE_INTERNAL")) {
    return <InternalDashboard />;
  }

  if (user.roles.includes("ROLE_EXTERNAL")) {
    return <ExternalDashboard />;
  }

  // Fail closed when the user has no recognised role.
  return <p>Access denied.</p>;
}

export default App;
