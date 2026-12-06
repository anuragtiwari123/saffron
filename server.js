require("dotenv").config();

const crypto = require("crypto");
const cors = require("cors");
const express = require("express");
const admin = require("firebase-admin");
const Razorpay = require("razorpay");
const { FieldValue, getFirestore } = require("firebase-admin/firestore");

const app = express();
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || (process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1");
const allowedOrigins = (process.env.CORS_ORIGINS || "http://127.0.0.1:4173,http://localhost:4173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const plans = Object.freeze({
  pro_monthly: Object.freeze({ amount: 29900, credits: 1000, duration: "monthly", durationDays: 30, type: "pro", description: "Saffron Pro 30 Days" }),
  pro_yearly: Object.freeze({ amount: 199900, credits: 1000, duration: "yearly", durationDays: 365, type: "pro", description: "Saffron Pro 365 Days" }),
  credits_500: Object.freeze({ amount: 14900, credits: 500, duration: "one-time", type: "topup", description: "Saffron 500 AI Credits" }),
  credits_2000: Object.freeze({ amount: 49900, credits: 2000, duration: "one-time", type: "topup", description: "Saffron 2,000 AI Credits" })
});

const aiCreditCosts = Object.freeze({
  "ai-image-generator": 20,
  "ai-video-generator": 10,
  "ai-avatar": 25,
  "ai-design-logo-generator": 10,
  "ai-voice-generator": 10,
  "auto-caption-generator": 15,
  "remove-background": 20,
  "image-upscaler": 5
});
const premiumAICreditTools = new Set([
  "ai-avatar",
  "ai-design-logo-generator",
  "remove-background",
  "image-upscaler"
]);

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("This website origin is not allowed by the checkout API."));
  },
  methods: ["GET", "POST"],
  allowedHeaders: ["Authorization", "Content-Type"]
}));
app.use(express.json({ limit: "32kb" }));

let firebaseServices;
let razorpayClient;

function getFirebaseServices() {
  if (firebaseServices) return firebaseServices;

  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId || projectId === "your-firebase-project-id") {
    throw new ApiError(503, "Firebase Admin is not configured in the project .env file.");
  }
  try {
    const firebaseApp = admin.apps.length
      ? admin.app()
      : admin.initializeApp({
          credential: admin.credential.applicationDefault(),
          projectId
        });
    firebaseServices = {
      auth: admin.auth(firebaseApp),
      db: getFirestore(firebaseApp)
    };
  } catch (error) {
    console.error("Firebase Admin initialization failed:", error && (error.code || error.name));
    throw new ApiError(503, "Firebase Admin credentials could not be loaded. Check GOOGLE_APPLICATION_CREDENTIALS or ADC.");
  }
  return firebaseServices;
}

function getRazorpay() {
  if (razorpayClient) return razorpayClient;
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    throw new ApiError(503, "Razorpay keys are not configured in the project .env file.");
  }
  razorpayClient = new Razorpay({ key_id: keyId, key_secret: keySecret });
  return razorpayClient;
}

function sendError(response, error, context) {
  const status = error instanceof ApiError ? error.status : 500;
  if (status >= 500) console.error(`${context}:`, error && (error.code || error.name || "Unexpected error"));
  response.status(status).json({
    detail: error instanceof ApiError ? error.message : "The checkout service could not complete this request."
  });
}

async function requireFirebaseUser(request, response, next) {
  const authorization = request.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return response.status(401).json({ detail: "A Firebase sign-in is required." });
  }

  let services;
  try {
    services = getFirebaseServices();
  } catch (error) {
    return sendError(response, error, "Firebase Admin initialization failed");
  }
  try {
    request.firebaseUser = await services.auth.verifyIdToken(match[1], true);
    return next();
  } catch (error) {
    if (error && error.code === "auth/certificate-fetch-failed") {
      return sendError(response, new ApiError(503, "Firebase token verification is temporarily unavailable."), "Firebase token verification failed");
    }
    return response.status(401).json({ detail: "The Firebase sign-in token is invalid or expired." });
  }
}

function isValidPaymentSignature(orderId, paymentId, signature, secret) {
  return isValidSignature(`${orderId}|${paymentId}`, signature, secret);
}

function isValidSignature(message, signature, secret) {
  const expected = crypto.createHmac("sha256", secret).update(message).digest();
  let actual;
  try {
    actual = Buffer.from(signature, "hex");
  } catch {
    return false;
  }
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function currentCreditBalance(profile) {
  const credits = profile.aiCredits === undefined
    ? (profile.credits === undefined ? 0 : profile.credits)
    : profile.aiCredits;
  if (!Number.isSafeInteger(credits) || credits < 0) {
    throw new ApiError(409, "The account AI credit balance is invalid.");
  }
  return credits;
}

function profileHasActivePro(profile) {
  if (!(profile.plan === "pro" || profile.isPremium === true)) return false;
  if (!profile.planExpiry) return true;
  const expiry = profile.planExpiry.toDate ? profile.planExpiry.toDate() : new Date(profile.planExpiry);
  return Number.isFinite(expiry.getTime()) && expiry.getTime() > Date.now();
}

function addCalendarMonths(value, count) {
  const monthStart = new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth() + count, 1));
  const lastDay = new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 0)).getUTCDate();
  monthStart.setUTCDate(Math.min(value.getUTCDate(), lastDay));
  monthStart.setUTCHours(value.getUTCHours(), value.getUTCMinutes(), value.getUTCSeconds(), value.getUTCMilliseconds());
  return monthStart;
}

function addUtcDays(value, count) {
  const expiry = new Date(value);
  expiry.setUTCDate(expiry.getUTCDate() + count);
  return expiry;
}

function dateValue(value) {
  if (!value) return null;
  const date = value.toDate ? value.toDate() : new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

app.get("/health", (request, response) => {
  response.json({ status: "ok", service: "clipcraft-payments" });
});

app.post("/api/payments/orders", requireFirebaseUser, async (request, response) => {
  const { plan_id: planId, duration, credit_amount: creditAmount } = request.body || {};
  const plan = plans[planId];
  if (!plan || duration !== plan.duration || Number(creditAmount) !== plan.credits) {
    return response.status(400).json({ detail: "That Saffron plan selection is invalid or out of date." });
  }

  try {
    const razorpay = getRazorpay();
    const { db } = getFirebaseServices();
    let order;
    try {
      order = await razorpay.orders.create({
        amount: plan.amount,
        currency: "INR",
        receipt: `cc_${crypto.randomBytes(12).toString("hex")}`,
        notes: { clipcraft_uid: request.firebaseUser.uid, plan_id: planId, duration: plan.duration }
      });
    } catch (error) {
      console.error("Razorpay order API failed:", error && (error.code || error.name));
      throw new ApiError(502, "Razorpay could not create the payment order.");
    }
    if (!order || !order.id || order.amount !== plan.amount || order.currency !== "INR") {
      throw new ApiError(502, "Razorpay returned incomplete checkout details.");
    }
    await db.collection("razorpayOrders").doc(order.id).create({
      uid: request.firebaseUser.uid,
      planId,
      duration: plan.duration,
      amount: plan.amount,
      currency: "INR",
      credits: plan.credits,
      status: "created",
      createdAt: FieldValue.serverTimestamp()
    });
    return response.status(201).json({
      type: "order",
      id: order.id,
      plan_id: planId,
      duration: plan.duration,
      credits: plan.credits,
      amount: plan.amount,
      currency: "INR",
      key_id: process.env.RAZORPAY_KEY_ID,
      description: plan.description
    });
  } catch (error) {
    return sendError(response, error, "Razorpay order creation failed");
  }
});

app.post("/api/payments/verify", requireFirebaseUser, async (request, response) => {
  const {
    razorpay_order_id: orderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature
  } = request.body || {};
  if (typeof orderId !== "string" || !orderId || typeof paymentId !== "string" || !paymentId ||
      typeof signature !== "string" || !signature) {
    return response.status(400).json({ detail: "A Razorpay order, payment, and signature are required." });
  }
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return response.status(503).json({ detail: "Razorpay keys are not configured in the project .env file." });
  if (!isValidPaymentSignature(orderId, paymentId, signature, secret)) {
    return response.status(400).json({ detail: "The Razorpay payment signature is invalid." });
  }

  try {
    const { db } = getFirebaseServices();
    const profileRef = db.collection("users").doc(request.firebaseUser.uid);
    const orderRef = db.collection("razorpayOrders").doc(orderId);
    const orderSnapshot = await orderRef.get();
    if (!orderSnapshot.exists) throw new ApiError(404, "The payment order was not found.");
    const orderData = orderSnapshot.data();
    if (orderData.uid !== request.firebaseUser.uid) {
      throw new ApiError(403, "This payment order belongs to a different account.");
    }
    const plan = plans[orderData.planId];
    if (!plan || !["pro", "topup"].includes(plan.type) || orderData.amount !== plan.amount ||
        orderData.currency !== "INR" || orderData.credits !== plan.credits ||
        orderData.duration !== plan.duration) {
      throw new ApiError(409, "The stored payment order details are invalid.");
    }

    let payment;
    try {
      payment = await getRazorpay().payments.fetch(paymentId);
    } catch (error) {
      console.error("Razorpay payment lookup failed:", error && (error.code || error.name));
      throw new ApiError(502, "Razorpay could not verify the payment.");
    }
    if (
      payment.order_id !== orderId ||
      payment.amount !== orderData.amount ||
      payment.currency !== "INR" ||
      payment.status !== "captured" ||
      payment.captured !== true
    ) {
      throw new ApiError(409, "The payment is not captured for this order.");
    }

    const paymentRef = db.collection("razorpayPayments").doc(paymentId);
    const result = await db.runTransaction(async (transaction) => {
      const [currentOrderSnapshot, paymentSnapshot, profileSnapshot] = await Promise.all([
        transaction.get(orderRef),
        transaction.get(paymentRef),
        transaction.get(profileRef)
      ]);
      if (!currentOrderSnapshot.exists) throw new ApiError(404, "The payment order was not found.");
      const currentOrder = currentOrderSnapshot.data();
      if (currentOrder.uid !== request.firebaseUser.uid) {
        throw new ApiError(403, "This payment order belongs to a different account.");
      }
      if (currentOrder.status === "paid") {
        if (currentOrder.paymentId !== paymentId) {
          throw new ApiError(409, "This order was already verified with another payment.");
        }
        const profile = profileSnapshot.exists ? profileSnapshot.data() : {};
        return {
          creditsAdded: 0,
          alreadyProcessed: true,
          aiCredits: currentCreditBalance(profile),
          planExpiry: dateValue(profile.planExpiry)
        };
      }
      if (paymentSnapshot.exists) throw new ApiError(409, "This payment was already applied.");
      const profile = profileSnapshot.exists ? profileSnapshot.data() : {};
      const credits = currentCreditBalance(profile) + plan.credits;
      const profileUpdates = {
        uid: request.firebaseUser.uid,
        email: request.firebaseUser.email || "",
        credits,
        aiCredits: credits,
        updatedAt: FieldValue.serverTimestamp()
      };
      let planExpiry = null;
      if (plan.type === "pro") {
        const now = new Date();
        const currentExpiry = dateValue(profile.planExpiry);
        const activePro = profileHasActivePro(profile);
        const keepsUnboundedPro = activePro && !profile.planExpiry;
        const extendingActivePlan = activePro && currentExpiry;
        const startsAt = extendingActivePlan ? currentExpiry : now;
        planExpiry = keepsUnboundedPro ? null : addUtcDays(startsAt, plan.durationDays);
        profileUpdates.isPremium = true;
        profileUpdates.plan = "pro";
        profileUpdates.planDuration = plan.duration;
        profileUpdates.planExpiry = planExpiry;
        profileUpdates.unlockedTemplates = true;
        if (plan.duration === "yearly" && planExpiry) {
          const currentCreditAt = dateValue(profile.monthlyCreditNextAt);
          profileUpdates.monthlyCreditsThrough = planExpiry;
          profileUpdates.monthlyCreditNextAt = profile.planDuration === "yearly" &&
            extendingActivePlan && currentCreditAt
            ? currentCreditAt
            : addCalendarMonths(startsAt, 1);
        }
      }
      transaction.set(profileRef, profileUpdates, { merge: true });
      transaction.update(orderRef, {
        status: "paid",
        paymentId,
        paidAt: FieldValue.serverTimestamp()
      });
      transaction.create(paymentRef, {
        uid: request.firebaseUser.uid,
        orderId,
        planId: orderData.planId,
        creditsAdded: plan.credits,
        processedAt: FieldValue.serverTimestamp()
      });
      return {
        creditsAdded: plan.credits,
        alreadyProcessed: false,
        aiCredits: credits,
        planExpiry
      };
    });

    if (plan.type === "pro") {
      return response.json({
        plan: "pro",
        isPremium: true,
        unlockedTemplates: true,
        ...result,
        planExpiry: result.planExpiry ? result.planExpiry.toISOString() : null
      });
    }
    return response.json({ plan: "topup", ...result });
  } catch (error) {
    return sendError(response, error, "Razorpay payment verification failed");
  }
});

app.get("/api/ai/credits", requireFirebaseUser, async (request, response) => {
  try {
    const { db } = getFirebaseServices();
    const profileRef = db.collection("users").doc(request.firebaseUser.uid);
    const profile = await db.runTransaction(async (transaction) => {
      const profileSnapshot = await transaction.get(profileRef);
      if (!profileSnapshot.exists) throw new ApiError(404, "The Saffron account profile was not found.");
      const current = profileSnapshot.data();
      const balance = currentCreditBalance(current);
      let updatedBalance = balance;
      let updatedProfile = current;
      const updates = {};
      if (current.trialCreditsGranted !== true) {
        updatedBalance += 20;
        if (!Number.isSafeInteger(updatedBalance)) throw new ApiError(409, "The account AI credit balance is invalid.");
        updates.credits = updatedBalance;
        updates.aiCredits = updatedBalance;
        updates.trialCreditsGranted = true;
        updatedProfile = { ...current, credits: updatedBalance, aiCredits: updatedBalance, trialCreditsGranted: true };
      }

      const monthlyCreditsThrough = dateValue(updatedProfile.monthlyCreditsThrough) ||
        (updatedProfile.planDuration === "yearly" ? dateValue(updatedProfile.planExpiry) : null);
      if (monthlyCreditsThrough && profileHasActivePro(updatedProfile)) {
        const now = new Date();
        let nextCreditAt = dateValue(updatedProfile.monthlyCreditNextAt);
        if (!nextCreditAt) {
          nextCreditAt = addCalendarMonths(now, 1);
          updates.monthlyCreditNextAt = nextCreditAt;
          updatedProfile = { ...updatedProfile, monthlyCreditNextAt: nextCreditAt };
        } else {
          let monthsDue = 0;
          while (nextCreditAt <= now && nextCreditAt < monthlyCreditsThrough && monthsDue < 12) {
            monthsDue += 1;
            nextCreditAt = addCalendarMonths(nextCreditAt, 1);
          }
          if (monthsDue) {
            updatedBalance += 1000 * monthsDue;
            if (!Number.isSafeInteger(updatedBalance)) throw new ApiError(409, "The account AI credit balance is invalid.");
            updates.credits = updatedBalance;
            updates.aiCredits = updatedBalance;
            updates.monthlyCreditNextAt = nextCreditAt;
            updatedProfile = {
              ...updatedProfile,
              credits: updatedBalance,
              aiCredits: updatedBalance,
              monthlyCreditNextAt: nextCreditAt
            };
          }
        }
      }
      if (Object.keys(updates).length) {
        updates.updatedAt = FieldValue.serverTimestamp();
        transaction.update(profileRef, updates);
      }
      return updatedProfile;
    });
    const credits = currentCreditBalance(profile);
    const activePro = profileHasActivePro(profile);
    const planExpiry = profile.planExpiry && profile.planExpiry.toDate
      ? profile.planExpiry.toDate().toISOString()
      : profile.planExpiry || null;
    return response.json({
      plan: activePro ? "pro" : "free",
      planExpiry,
      aiCredits: credits,
      unlockedTemplates: activePro
    });
  } catch (error) {
    return sendError(response, error, "AI credit balance lookup failed");
  }
});

app.post("/api/ai/credits/consume", requireFirebaseUser, async (request, response) => {
  const { tool_id: toolId, credits: requestedCredits, request_id: requestId } = request.body || {};
  const creditCost = aiCreditCosts[toolId];
  if (!creditCost || Number(requestedCredits) !== creditCost ||
      typeof requestId !== "string" || !/^[a-f0-9]{32}$/i.test(requestId)) {
    return response.status(400).json({ detail: "The requested AI credit charge is invalid." });
  }
  try {
    const { db } = getFirebaseServices();
    const profileRef = db.collection("users").doc(request.firebaseUser.uid);
    const transactionRef = db.collection("aiCreditTransactions").doc(`${request.firebaseUser.uid}_${requestId}`);
    const result = await db.runTransaction(async (transaction) => {
      const [profileSnapshot, transactionSnapshot] = await Promise.all([
        transaction.get(profileRef),
        transaction.get(transactionRef)
      ]);
      if (!profileSnapshot.exists) throw new ApiError(404, "The Saffron account profile was not found.");
      const profile = profileSnapshot.data();
      if (transactionSnapshot.exists) {
        const previous = transactionSnapshot.data();
        if (previous.uid !== request.firebaseUser.uid ||
            previous.toolId !== toolId ||
            previous.credits !== creditCost) {
          throw new ApiError(409, "This AI generation request was already used for a different charge.");
        }
        return { creditsDeducted: creditCost, aiCredits: currentCreditBalance(profile), alreadyProcessed: true };
      }
      if (premiumAICreditTools.has(toolId) && !profileHasActivePro(profile)) {
        throw new ApiError(403, "An active Saffron Pro plan is required for this AI tool.");
      }
      const credits = currentCreditBalance(profile);
      if (credits < creditCost) throw new ApiError(402, `Insufficient AI credits. This tool needs ${creditCost} credits.`);
      const nextCredits = credits - creditCost;
      transaction.update(profileRef, {
        credits: nextCredits,
        aiCredits: nextCredits,
        updatedAt: FieldValue.serverTimestamp()
      });
      transaction.create(transactionRef, {
        uid: request.firebaseUser.uid,
        toolId,
        credits: creditCost,
        createdAt: FieldValue.serverTimestamp()
      });
      return { creditsDeducted: creditCost, aiCredits: nextCredits };
    });
    return response.json(result);
  } catch (error) {
    return sendError(response, error, "AI credit consumption failed");
  }
});

app.use((error, request, response, next) => {
  if (response.headersSent) return next(error);
  if (error instanceof SyntaxError && Object.prototype.hasOwnProperty.call(error, "body")) {
    return response.status(400).json({ detail: "Request body must be valid JSON." });
  }
  return sendError(response, error, "Unhandled checkout API error");
});

app.listen(port, host, () => {
  console.log(`Saffron checkout API listening on ${host}:${port}`);
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    console.warn("Checkout is not ready: add your rotated Razorpay key pair to the local .env file.");
  }
  if (!process.env.FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID === "your-firebase-project-id") {
    console.warn("Checkout is not ready: configure Firebase Admin in the local .env file.");
  }
});
