// The Send SMS hook, kept here so it is reviewable and versioned. It runs as a
// Supabase Edge Function; the dashboard copy is what actually serves traffic,
// so deploy after changing this file.
//
// Two faults were found after Myket rejected 1.27.0 with "Invalid payload sent
// to hook", both of them below.
import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";

type SmsHookEvent = {
  user?: {
    phone?: string;
    // Supabase puts the target number here for a phone *change*, leaving
    // `phone` as the account's current one — which is null for an anonymous
    // account. Reading only `phone` meant every attempt to attach a number
    // from «حساب من» was rejected as an invalid payload, while ordinary
    // sign-in kept working because there `phone` is the target.
    new_phone?: string;
  };
  sms?: { otp?: string };
};

/** Melipayamak wants 09xxxxxxxxx, Supabase sends +989xxxxxxxxx. */
function normalizeIranPhone(phone: string) {
  return phone.replace(/^\+98/, "0");
}

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const hookSecret = Deno.env.get("SEND_SMS_HOOK_SECRET");
  const username = Deno.env.get("MELIPAYAMAK_USERNAME");
  const password = Deno.env.get("MELIPAYAMAK_PASSWORD");
  const bodyId = Deno.env.get("MELIPAYAMAK_BODY_ID");

  if (!hookSecret || !username || !password || !bodyId) {
    console.error("Missing SMS configuration");
    return new Response("SMS service is not configured", { status: 500 });
  }

  let event: SmsHookEvent;
  try {
    const payload = await request.text();
    const headers = Object.fromEntries(request.headers);
    event = new Webhook(hookSecret.replace("v1,whsec_", "")).verify(payload, headers) as SmsHookEvent;
  } catch (error) {
    console.error("Invalid SMS hook signature", error);
    return new Response("Unauthorized hook request", { status: 401 });
  }

  // Sign-in carries the number in `phone`; attaching a number to an existing
  // account carries it in `new_phone`. Take whichever is present.
  const phone = event.user?.new_phone ?? event.user?.phone;
  const otp = event.sms?.otp;
  if (!phone || !otp) {
    // Say which half is missing. The old message named neither, so a store
    // reviewer's rejection was the first anyone heard of this.
    console.error("Rejecting hook payload", {
      hasPhone: Boolean(event.user?.phone),
      hasNewPhone: Boolean(event.user?.new_phone),
      hasOtp: Boolean(otp),
    });
    return new Response("Invalid SMS hook payload", { status: 400 });
  }

  const form = new URLSearchParams({
    username,
    password,
    text: otp,
    to: normalizeIranPhone(phone),
    bodyId,
  });

  // NOT awaited. Supabase gives an auth hook five seconds in total, and
  // Melipayamak needs more than that on a slow run — awaiting it produced
  // "failed to reach hook within maximum time of 5 seconds" and no SMS at all.
  //
  // The original code fired the request and dropped the promise, which risks
  // the worker being torn down the moment it responds, cancelling the send.
  // waitUntil is the middle path: Auth gets its answer immediately, and the
  // runtime keeps this invocation alive until the request finishes, so a
  // rejection still reaches the log.
  const send = fetch("https://rest.payamak-panel.com/api/SendSMS/BaseServiceNumber", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
    signal: AbortSignal.timeout(15000),
  })
    .then(async (providerResponse) => {
      const body = await providerResponse.text();
      if (!providerResponse.ok) {
        console.error("Melipayamak rejected the OTP", providerResponse.status, body);
        return;
      }
      // The provider answers 200 even for failures, with a short numeric error
      // code where a message id would be. Logged, not thrown: by now Auth has
      // already been told the message is on its way.
      const receipt = body.replace(/[^0-9-]/g, "");
      if (!receipt || receipt.length < 6 || receipt.startsWith("-")) {
        console.error("Melipayamak returned an error code", body);
      }
    })
    .catch((error) => console.error("Melipayamak request failed", error));

  const runtime = (globalThis as { EdgeRuntime?: { waitUntil?: (promise: Promise<unknown>) => void } }).EdgeRuntime;
  runtime?.waitUntil?.(send);

  return new Response(JSON.stringify({}), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
