// Policy checks for the allowlist rule. Run with: npm test
// The rules screen promises that an empty allowlist means only your own
// connected wallet can receive withdrawals. These tests hold the engine
// to that promise, because the default policy ships with an empty list.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkWithdrawal, DEFAULT_POLICY } from "../src/policy.ts";

const OWN = "NQ09 0000 0000 0000 0000 0000 0000 0000 0000";
const OTHER = "NQ55 1111 1111 1111 1111 1111 1111 1111 1111";

function check(policy, overrides = {}) {
  return checkWithdrawal(policy, {
    amount: 5,
    toAddress: OTHER,
    spentToday: 0,
    confirmed: true,
    connectedWalletAddress: OWN,
    ...overrides,
  });
}

test("empty allowlist lets the connected wallet receive", () => {
  const result = check(DEFAULT_POLICY, { toAddress: OWN });
  assert.equal(result.decision, "ALLOWED");
});

test("empty allowlist blocks any other address", () => {
  const result = check(DEFAULT_POLICY, { toAddress: OTHER });
  assert.equal(result.decision, "BLOCKED");
  assert.equal(result.rule, "allowlist");
});

test("empty allowlist with no wallet connected blocks everyone", () => {
  for (const connectedWalletAddress of [null, undefined, "", "   "]) {
    const result = check(DEFAULT_POLICY, {
      toAddress: OWN,
      connectedWalletAddress,
    });
    assert.equal(result.decision, "BLOCKED");
    assert.equal(result.rule, "allowlist");
  }
});

test("casing and spacing do not change which wallet an address is", () => {
  const unspaced = OWN.replace(/\s+/g, "").toLowerCase();
  const padded = `  ${OWN.toLowerCase()}  `;
  for (const toAddress of [unspaced, padded]) {
    const result = check(DEFAULT_POLICY, { toAddress });
    assert.equal(result.decision, "ALLOWED");
  }
});

test("blank allowlist entries count as an empty allowlist", () => {
  const policy = { ...DEFAULT_POLICY, allowlist: ["", "   "] };
  assert.equal(check(policy, { toAddress: OWN }).decision, "ALLOWED");
  assert.equal(check(policy, { toAddress: OTHER }).decision, "BLOCKED");
});

test("non-empty allowlist behaves as before", () => {
  const policy = { ...DEFAULT_POLICY, allowlist: [OTHER] };
  assert.equal(check(policy, { toAddress: OTHER }).decision, "ALLOWED");
  const blocked = check(policy, {
    toAddress: "NQ77 2222 2222 2222 2222 2222 2222 2222 2222",
  });
  assert.equal(blocked.decision, "BLOCKED");
  assert.equal(blocked.rule, "allowlist");
});

test("non-empty allowlist gives the connected wallet no special pass", () => {
  const policy = { ...DEFAULT_POLICY, allowlist: [OTHER] };
  const result = check(policy, { toAddress: OWN });
  assert.equal(result.decision, "BLOCKED");
  assert.equal(result.rule, "allowlist");
});

test("allowlist containing the connected wallet lets it receive", () => {
  const policy = { ...DEFAULT_POLICY, allowlist: [OWN] };
  const result = check(policy, { toAddress: OWN.toLowerCase() });
  assert.equal(result.decision, "ALLOWED");
});
