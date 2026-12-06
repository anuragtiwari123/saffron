import { firebaseConfigured, getCurrentUser, getUserProfile } from "./firebase-client.js";

const costs = Object.freeze({
  "ai-image-generator": 20,
  "ai-video-generator": 10,
  "ai-avatar": 25,
  "ai-design-logo-generator": 10,
  "ai-voice-generator": 10,
  "auto-caption-generator": 15,
  "remove-background": 20,
  "image-upscaler": 5
});

const geminiToolIds = new Set([
  "ai-video-generator",
  "ai-voice-generator",
  "auto-caption-generator"
]);

async function responseMessage(response) {
  let payload = {};
  try { payload = await response.json(); } catch {}
  return payload.detail || payload.message || `Credit service failed (${response.status}).`;
}

function balanceFor(profile) {
  const balance = profile.aiCredits === undefined ? profile.credits : profile.aiCredits;
  return Number.isSafeInteger(balance) && balance >= 0 ? balance : 0;
}

function hasGeminiKey() {
  try {
    return Boolean(window.ClipCraftAI?.getGeminiApiKey());
  } catch (error) {
    throw new Error(`Could not read the Gemini API key: ${error.message || String(error)}`);
  }
}

function generationRequestId() {
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function getAIAccountState(userOverride) {
  if (!firebaseConfigured) throw new Error("Firebase sign-in is not configured.");
  const user = userOverride || await getCurrentUser();
  if (!user) throw new Error("Sign in to manage AI credits or unlock Pro exports.");
  const [profile, token] = await Promise.all([getUserProfile(user), user.getIdToken()]);
  let response;
  try {
    response = await fetch("/api/ai/credits", {
      headers: { Authorization: `Bearer ${token}` }
    });
  } catch (error) {
    throw new Error(`Could not check your AI credit balance: ${error.message || String(error)}`);
  }
  if (!response.ok) throw new Error(await responseMessage(response));
  const serverState = await response.json();
  const account = { ...profile, ...serverState };
  window.ClipCraftSite?.updateAccountExperience(account);
  return { user, profile: account, aiCredits: balanceFor(account), isPro: account.plan === "pro" };
}

export async function syncAIAccountState() {
  if (!firebaseConfigured) return null;
  const user = await getCurrentUser();
  return user ? getAIAccountState(user) : null;
}

export async function beginAIGeneration(toolId) {
  const cost = costs[toolId] || 0;
  if (!cost) return { toolId, cost: 0, charged: false };

  const useByok = geminiToolIds.has(toolId) && hasGeminiKey();
  if (!firebaseConfigured) {
    if (useByok) return { toolId, cost: 0, charged: false, byok: true };
    throw new Error("Connect an account with AI credits or add your Gemini API key in Settings.");
  }
  let accountState;
  try {
    accountState = await getAIAccountState();
  } catch (error) {
    if (useByok) {
      return { toolId, cost: 0, charged: false, byok: true };
    }
    throw error;
  }
  const { user, profile, aiCredits: balance } = accountState;
  if (balance < cost) {
    if (useByok) return { toolId, cost: 0, charged: false, byok: true };
    throw new Error(`Insufficient AI credits. ${toolId} needs ${cost} credits; your balance is ${balance}. Top up credits or add your Gemini API key in Settings.`);
  }
  return { toolId, cost, charged: true, requestId: generationRequestId(), user, profile };
}

export async function completeAIGeneration(session) {
  if (!session?.charged) return null;
  const token = await session.user.getIdToken();
  let response;
  try {
    response = await fetch("/api/ai/credits/consume", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        tool_id: session.toolId,
        credits: session.cost,
        request_id: session.requestId
      })
    });
  } catch (error) {
    throw new Error(`Generation finished, but the credit service could not be reached: ${error.message || String(error)}`);
  }
  if (!response.ok) throw new Error(await responseMessage(response));
  const result = await response.json();
  if (!Number.isSafeInteger(result.aiCredits) || result.aiCredits < 0 ||
      result.creditsDeducted !== session.cost) {
    throw new Error("The credit service returned an invalid charge confirmation.");
  }
  window.ClipCraftSite?.updateAccountExperience({
    ...session.profile,
    aiCredits: result.aiCredits,
    credits: result.aiCredits
  });
  return result;
}

export function getAICreditCost(toolId) {
  return costs[toolId] || 0;
}

window.ClipCraftAIService = {
  begin: beginAIGeneration,
  complete: completeAIGeneration,
  getCost: getAICreditCost,
  getAccountState: getAIAccountState,
  syncAccount: syncAIAccountState
};
