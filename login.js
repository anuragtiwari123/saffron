import {
  createEmailAccount,
  firebaseConfigured,
  getCurrentUser,
  signInWithEmail,
  signInWithGoogle
} from "./firebase-client.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const validPlanIds = new Set(["pro_monthly", "pro_yearly", "credits_500", "credits_2000"]);
const selectedPlan = params.get("plan");
const mode = { signUp: false };

function setStatus(message, isError = false) {
  $("authStatus").textContent = message;
  $("authStatus").dataset.error = String(isError);
}

function destinationAfterAuth() {
  if (params.get("next") !== "premium.html") return "index.html";
  const plan = validPlanIds.has(selectedPlan) ? `&plan=${encodeURIComponent(selectedPlan)}` : "";
  return `premium.html?login=complete${plan}`;
}

function updateMode() {
  $("authHeading").textContent = mode.signUp ? "Create your account" : "Welcome back";
  $("authIntro").textContent = mode.signUp
    ? "Create an account to save your Premium status and AI credits."
    : "Sign in to manage your Premium access and AI credits.";
  $("displayNameField").hidden = !mode.signUp;
  $("password").autocomplete = mode.signUp ? "new-password" : "current-password";
  $("submitAuth").textContent = mode.signUp ? "Create account" : "Login";
  $("authSwitchText").textContent = mode.signUp ? "Already have an account?" : "New to Saffron?";
  $("toggleAuthMode").textContent = mode.signUp ? "Login" : "Create an account";
  setStatus("");
}

async function completeAuth(action) {
  const submit = $("submitAuth");
  submit.disabled = true;
  $("googleAuth").disabled = true;
  setStatus("Connecting to Firebase…");
  try {
    await action();
    location.assign(destinationAfterAuth());
  } catch (error) {
    setStatus(error.message || String(error), true);
  } finally {
    submit.disabled = false;
    $("googleAuth").disabled = false;
  }
}

$("authForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const email = $("email").value.trim();
  const password = $("password").value;
  if (!email || !password) {
    setStatus("Enter your email and password.", true);
    return;
  }
  if (mode.signUp && password.length < 6) {
    setStatus("Use a password with at least 6 characters.", true);
    return;
  }
  const action = mode.signUp
    ? () => createEmailAccount(email, password, $("displayName").value)
    : () => signInWithEmail(email, password);
  completeAuth(action);
});

$("googleAuth").addEventListener("click", () => completeAuth(signInWithGoogle));
$("toggleAuthMode").addEventListener("click", () => {
  mode.signUp = !mode.signUp;
  updateMode();
});

updateMode();

if (!firebaseConfigured) {
  setStatus("Firebase is not configured. Paste the web config in firebase-client.js and enable Email/Password and Google sign-in.", true);
  $("submitAuth").disabled = true;
  $("googleAuth").disabled = true;
} else {
  getCurrentUser().then((user) => {
    if (user) setStatus(`Signed in as ${user.email || user.displayName || "your account"}.`);
  }).catch((error) => setStatus(`Could not read the Firebase session: ${error.message || String(error)}`, true));
}
