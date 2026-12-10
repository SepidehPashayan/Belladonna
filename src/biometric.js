
const KEY = "bd-passkeys";
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export const has = (id) => !!read()[id];
export const hasAny = () => Object.keys(read()).length > 0;
export async function supported() {
  try { return !!window.PublicKeyCredential && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch { return false; }
}
export async function enroll(user) {
  const cred = await navigator.credentials.create({ publicKey: {
    challenge: crypto.getRandomValues(new Uint8Array(32)),
    rp: { name: "Belladonna" },
    user: { id: new TextEncoder().encode(String(user.id)), name: user.email, displayName: user.username },
    pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "preferred" },
    timeout: 60000,
  } });
  const all = read(); all[user.id] = b64(cred.rawId); localStorage.setItem(KEY, JSON.stringify(all));
}
export async function authenticate() {
  const entries = Object.entries(read());
  const a = await navigator.credentials.get({ publicKey: {
    challenge: crypto.getRandomValues(new Uint8Array(32)),
    allowCredentials: entries.map(([, v]) => ({ type: "public-key", id: unb64(v) })),
    userVerification: "required", timeout: 60000,
  } });
  const raw = b64(a.rawId);
  return Number(entries.find(([, v]) => v === raw)?.[0]);
}