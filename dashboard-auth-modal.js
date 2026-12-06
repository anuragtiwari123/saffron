import {
  createEmailAccount,
  firebaseConfigured,
  getCurrentUser,
  signInWithEmail,
  signInWithGoogle
} from "./firebase-client.js";
import { refreshSiteAuthNavigation } from "./site-auth.js";

const $ = (id) => document.getElementById(id);
const loginModal = $("dashboardLoginModal");
const authForm = $("dashboardAuthForm");
let signUpMode = false;

function setAuthStatus(message, isError = false) {
  const status = $("dashboardAuthStatus");
  status.textContent = message;
  status.dataset.error = String(isError);
}

function updateAuthMode() {
  $("dashboardLoginHeading").textContent = signUpMode ? "Create your account" : "Sign in to Saffron";
  $("dashboardLoginIntro").textContent = signUpMode
    ? "Create an account to manage your profile and AI credits."
    : "Sign in or create an account to manage your profile and AI credits.";
  $("dashboardAuthName").hidden = !signUpMode;
  $("dashboardAuthNameLabel").hidden = !signUpMode;
  $("dashboardAuthPassword").autocomplete = signUpMode ? "new-password" : "current-password";
  $("dashboardAuthSubmit").textContent = signUpMode ? "Create account" : "Login with email";
  $("dashboardAuthSwitchText").textContent = signUpMode ? "Already have an account?" : "New to Saffron?";
  $("dashboardAuthModeToggle").textContent = signUpMode ? "Login" : "Create an account";
  setAuthStatus("");
}

function showSignedInState(user) {
  $("dashboardLoginHeading").textContent = "You’re signed in";
  $("dashboardLoginIntro").textContent = `Signed in as ${user.email || user.displayName || "your Saffron account"}.`;
  $("dashboardAuthForm").hidden = true;
  document.querySelector(".dashboard-auth-divider").hidden = true;
  $("dashboardGoogleAuth").hidden = true;
  document.querySelector(".dashboard-auth-switch").hidden = true;
  $("dashboardPremiumLink").hidden = false;
  setAuthStatus("Your projects and account credits are ready.");
}

function showSignInForm() {
  signUpMode = false;
  $("dashboardAuthForm").hidden = false;
  document.querySelector(".dashboard-auth-divider").hidden = false;
  $("dashboardGoogleAuth").hidden = false;
  document.querySelector(".dashboard-auth-switch").hidden = false;
  $("dashboardPremiumLink").hidden = true;
  updateAuthMode();
}

async function openLoginModal() {
  if (!loginModal.open) loginModal.showModal();
  if (!firebaseConfigured) {
    showSignInForm();
    $("dashboardAuthSubmit").disabled = true;
    $("dashboardGoogleAuth").disabled = true;
    setAuthStatus("Sign-in is temporarily unavailable. Please try again later.", true);
    return;
  }
  $("dashboardAuthSubmit").disabled = false;
  $("dashboardGoogleAuth").disabled = false;
  setAuthStatus("Checking your account…");
  try {
    const user = await getCurrentUser();
    if (user) showSignedInState(user);
    else showSignInForm();
  } catch (error) {
    showSignInForm();
    setAuthStatus(`Could not check your sign-in status: ${error.message || String(error)}`, true);
  }
}

async function completeSignIn(action, button) {
  button.disabled = true;
  $("dashboardGoogleAuth").disabled = true;
  $("dashboardAuthSubmit").disabled = true;
  setAuthStatus("Connecting to your account…");
  try {
    const user = await action();
    showSignedInState(user);
    try {
      await refreshSiteAuthNavigation();
    } catch (error) {
      console.error("Could not refresh Saffron account navigation.", error);
    }
  } catch (error) {
    setAuthStatus(error.message || String(error), true);
  } finally {
    $("dashboardGoogleAuth").disabled = false;
    $("dashboardAuthSubmit").disabled = false;
  }
}

authForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const email = $("dashboardAuthEmail").value.trim();
  const password = $("dashboardAuthPassword").value;
  if (!email || !password) {
    setAuthStatus("Enter your email and password.", true);
    return;
  }
  if (signUpMode && password.length < 6) {
    setAuthStatus("Use a password with at least 6 characters.", true);
    return;
  }
  const action = signUpMode
    ? () => createEmailAccount(email, password, $("dashboardAuthName").value)
    : () => signInWithEmail(email, password);
  completeSignIn(action, $("dashboardAuthSubmit"));
});

$("dashboardGoogleAuth").addEventListener("click", () => {
  completeSignIn(signInWithGoogle, $("dashboardGoogleAuth"));
});
$("dashboardAuthModeToggle").addEventListener("click", () => {
  signUpMode = !signUpMode;
  updateAuthMode();
});
$("dashboardAccountButton").addEventListener("click", openLoginModal);
document.addEventListener("click", (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  const closeButton = target.closest("[data-close-dashboard-modal]");
  if (closeButton) {
    closeButton.closest("dialog").close();
    return;
  }
  if (target.closest(".nav-login-cta")) {
    event.preventDefault();
    openLoginModal();
    return;
  }
  if (target.closest(".nav-download-cta,.app-cta")) {
    event.preventDefault();
    const modal = $("appComingSoonModal");
    if (!modal.open) modal.showModal();
  }
});
document.querySelectorAll(".dashboard-modal").forEach((modal) => {
  modal.addEventListener("click", (event) => {
    if (event.target === modal) modal.close();
  });
});

if (!firebaseConfigured) {
  $("dashboardAuthSubmit").disabled = true;
  $("dashboardGoogleAuth").disabled = true;
}
updateAuthMode();
