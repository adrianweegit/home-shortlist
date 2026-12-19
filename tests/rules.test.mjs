// What each person may and may not do, checked against the real Firestore emulator.
import { test, before, beforeEach, after } from "node:test";
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertSucceeds as ok, assertFails as no } from "@firebase/rules-unit-testing";
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, writeBatch, serverTimestamp, arrayUnion } from "firebase/firestore";

const T = "t".repeat(32), OFF = "x".repeat(32);
const board = active => ({ active, items: { a: { name: "Home" } }, replies: {}, suggestions: [], files: [], agentNote: "" });
let env;
const as = (id, email, v = true) => env.authenticatedContext(id, { email, email_verified: v }).firestore();
const adrian = () => as("a", "adrian.wee79@gmail.com"), shernice = () => as("s", "meiyi77@gmail.com");
const bot = () => as("b", "hs-bot@number-bomb-a166b.firebaseapp.com", false);
const stranger = () => as("z", "someone@gmail.com"), anon = () => env.authenticatedContext("n").firestore();
const link = () => env.unauthenticatedContext().firestore();
const PATHS = ["hs_units/u1", "hs_units/u1/comments/c1", "hs_requests/r1", "hs_meta/places", "hs_meta/sale", "hs_meta/money", "hs_meta/plan_u1", "hs_meta/act_1"];

before(async () => { env = await initializeTestEnvironment({ projectId: "demo-home", firestore: { rules: readFileSync("../firestore.rules", "utf8"), host: "127.0.0.1", port: 8181 } }); });
after(() => env.cleanup());
beforeEach(async () => { await env.clearFirestore(); await env.withSecurityRulesDisabled(async c => { const d = c.firestore();
  for (const p of PATHS) await setDoc(doc(d, p), { x: 1 });
  await setDoc(doc(d, "hs_board", T), board(true)); await setDoc(doc(d, "hs_board", OFF), board(false));
  await setDoc(doc(d, "hs_board", T, "files", "f0"), { by: "agent" }); await setDoc(doc(d, "rooms/ABCD"), { v: 3 }); }); });

for (const [name, who] of [["Adrian", adrian], ["Shernice", shernice], ["research bot", bot]])
  test(`${name} can read, change, add and delete everything the app uses`, async () => { const d = who();
    for (const c of ["hs_units", "hs_units/u1/comments", "hs_requests", "hs_meta", "hs_board", `hs_board/${T}/files`]) await ok(getDocs(collection(d, c)));
    for (const p of PATHS) { await ok(getDoc(doc(d, p))); await ok(updateDoc(doc(d, p), { x: 2 })); await ok(setDoc(doc(d, p + "new"), { x: 1 })); await ok(deleteDoc(doc(d, p))); }
    await ok(updateDoc(doc(d, "hs_board", T), { items: {}, wants: "x" })); await ok(deleteDoc(doc(d, "hs_board", T, "files", "f0"))); await ok(deleteDoc(doc(d, "hs_board", T))); });

for (const [name, who] of [["a stranger with Google", stranger], ["an anonymous player", anon], ["someone not signed in", link], ["an unverified copy of Adrian's email", () => as("q", "adrian.wee79@gmail.com", false)]])
  test(`${name} cannot read or change private data`, async () => { const d = who();
    for (const p of PATHS) { await no(getDoc(doc(d, p))); await no(setDoc(doc(d, p), { x: 9 })); await no(deleteDoc(doc(d, p))); }
    for (const c of ["hs_units", "hs_requests", "hs_meta", "hs_board"]) await no(getDocs(collection(d, c))); });

test("Andrew's link: open, reply, note, suggest, mark as seen", async () => { const r = doc(link(), "hs_board", T);
  await ok(getDoc(r)); await ok(updateDoc(r, { agentSeenAt: serverTimestamp() }));
  await ok(updateDoc(r, { replies: { a: { state: "confirmed" } }, agentNote: "hi", replyAt: serverTimestamp() }));
  await ok(updateDoc(r, { suggestions: [{ url: "https://x.y", note: "" }], replyAt: serverTimestamp() })); });

test("Andrew's link: attach and open a file", async () => { const d = link(), b = writeBatch(d);
  b.set(doc(d, "hs_board", T, "files", "f1"), { unitId: "a", forUrl: "", name: "plan.jpg", type: "image/jpeg", dataUrl: "data:", by: "agent", size: 5, kind: "plan", at: serverTimestamp() });
  b.update(doc(d, "hs_board", T), { files: arrayUnion({ id: "f1" }), replyAt: serverTimestamp() });
  await ok(b.commit()); await ok(getDoc(doc(d, "hs_board", T, "files", "f1"))); });

test("Andrew's link cannot change our side, delete, or use a switched-off board", async () => { const d = link(), r = doc(d, "hs_board", T);
  await no(updateDoc(r, { items: {} })); await no(updateDoc(r, { active: false })); await no(deleteDoc(r)); await no(deleteDoc(doc(r, "files", "f0")));
  await no(getDoc(doc(d, "hs_board", OFF))); await no(updateDoc(doc(d, "hs_board", OFF), { agentNote: "x" })); });

test("the game's rooms are closed to everyone", async () => { for (const d of [anon(), link(), adrian()]) { await no(getDoc(doc(d, "rooms/ABCD"))); await no(setDoc(doc(d, "rooms/WXYZ"), { v: 3 })); } });
