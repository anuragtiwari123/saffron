import {
  firebaseConfigured,
  getCurrentUser,
  getUserProfile,
  signOutUser,
  subscribeToAuth,
  subscribeToUserProfile
} from "./firebase-client.js";

let authSubscription = null;
let profileSubscription = null;

function displayNameFor(user, profile) {
  const name = profile && profile.displayName || user.displayName || user.email || "Account";
  return name.includes("@") ? name.split("@")[0] : name;
}

async function renderNavigationUser(user) {
  const navigation = document.getElementById("siteNavigation");
  if (!navigation) return;
  const login = navigation.querySelector(".nav-login-cta");
  const controls = navigation.querySelector(".nav-user-controls");
  const name = navigation.querySelector(".nav-profile-name");
  const credits = navigation.querySelector(".nav-credit-badge");
  const status = navigation.querySelector(".nav-auth-status");
  if (!login || !controls) return;

  if (!user) {
    if (profileSubscription) profileSubscription();
    profileSubscription = null;
    login.hidden = false;
    controls.hidden = true;
    if (status) status.textContent = "";
    try { localStorage.removeItem("clipcraft.account.snapshot"); } catch (error) {
      console.error("Could not clear the cached Saffron account summary.", error);
    }
    return;
  }

  login.hidden = true;
  controls.hidden = false;
  if (name) name.textContent = displayNameFor(user, null);
  if (credits) credits.textContent = "Loading credits…";
  try {
    const profile = await getUserProfile(user);
    if (name) name.textContent = displayNameFor(user, profile);
    if (credits) credits.textContent = `${Number(profile.aiCredits) || 0} Credits`;
    window.ClipCraftSite?.updateAccountExperience(profile);
    if (profileSubscription) profileSubscription();
    profileSubscription = subscribeToUserProfile(user, (updatedProfile) => {
      if (!updatedProfile) return;
      if (name) name.textContent = displayNameFor(user, updatedProfile);
      if (credits) credits.textContent = `${Number(updatedProfile.aiCredits ?? updatedProfile.credits) || 0} Credits`;
      window.ClipCraftSite?.updateAccountExperience(updatedProfile);
    }, (error) => {
      console.error("Live Saffron profile updates could not be read.", error);
      if (status) status.textContent = "Live account updates are unavailable.";
    });
    if (status) status.textContent = "";
  } catch (error) {
    console.error("Could not load the Saffron account profile.", error);
    if (credits) credits.textContent = "Credits unavailable";
    if (status) status.textContent = "Account profile could not be loaded.";
  }
}

export async function initializeSiteAuthNavigation() {
  const navigation = document.getElementById("siteNavigation");
  if (!navigation) return;
  const login = navigation.querySelector(".nav-login-cta");
  if (!firebaseConfigured) {
    if (login) login.title = "Paste the Firebase web config in firebase-client.js to enable sign-in.";
    const status = navigation.querySelector(".nav-auth-status");
    if (status) status.textContent = "Firebase sign-in is not configured yet.";
    return;
  }

  const logout = navigation.querySelector(".nav-logout-cta");
  if (logout) {
    logout.addEventListener("click", async () => {
      logout.disabled = true;
      try {
        await signOutUser();
        await renderNavigationUser(null);
      } catch (error) {
        console.error("Saffron sign-out failed.", error);
        const status = navigation.querySelector(".nav-auth-status");
        if (status) status.textContent = `Could not sign out: ${error.message || String(error)}`;
      } finally {
        logout.disabled = false;
      }
    });
  }

  try {
    await renderNavigationUser(await getCurrentUser());
    if (authSubscription) authSubscription();
    authSubscription = subscribeToAuth((user) => {
      renderNavigationUser(user).catch((error) => {
        console.error("Could not refresh the Saffron account menu.", error);
      });
    });
  } catch (error) {
    console.error("Firebase sign-in navigation could not read the current session.", error);
    if (login) login.title = "Could not read the Firebase session. Check the Firebase configuration.";
    const status = navigation.querySelector(".nav-auth-status");
    if (status) status.textContent = `Sign-in status unavailable: ${error.message || String(error)}`;
  }
}

export async function refreshSiteAuthNavigation() {
  if (!firebaseConfigured) throw new Error("Firebase is not configured.");
  await renderNavigationUser(await getCurrentUser());
}
