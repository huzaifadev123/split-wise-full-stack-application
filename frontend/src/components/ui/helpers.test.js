import test from "node:test";
import assert from "node:assert/strict";
import { formatMoney, roundMoney } from "./money-utils.js";
import { getBalanceBarProps, getBalanceWidth } from "./balance-utils.js";
import { canRole } from "./role-permissions.js";
import { getSettlementPlan } from "./settlement-utils.js";

test("money helpers round to cents symmetrically and format at the edge", () => {
  assert.equal(roundMoney(1.005), 101);
  assert.equal(roundMoney(-1.005), -101);
  assert.equal(formatMoney(1234.5, "USD", "en-US"), "$1,234.50");
});

test("balance widths are bounded and handle invalid or empty totals", () => {
  assert.equal(getBalanceWidth(25, 100), 25);
  assert.equal(getBalanceWidth(150, 100), 100);
  assert.equal(getBalanceWidth(-5, 100), 0);
  assert.equal(getBalanceWidth(5, 0), 0);
  assert.equal(getBalanceWidth(Number.NaN, 100), 0);
});

test("BalanceBar exposes a labelled, bounded progress value", () => {
  assert.deepEqual(getBalanceBarProps("Sam", 25, 100), {
    role: "progressbar",
    ariaLabel: "Sam contribution",
    ariaValueMin: 0,
    ariaValueMax: 100,
    ariaValueNow: 25,
  });
});

test("role permissions match the trip actions supported by the UI", () => {
  assert.equal(canRole("owner", "deleteTrip"), true);
  assert.equal(canRole("manager", "inviteMember"), true);
  assert.equal(canRole("manager", "changeRoles"), false);
  assert.equal(canRole("treasurer", "recordContribution"), true);
  assert.equal(canRole("member", "recordContribution"), true);
  assert.equal(canRole("unknown", "recordContribution"), false);
});

test("equal-split settlement suggests the expected transfer", () => {
  const plan = getSettlementPlan([
    { id: "a", total: 200 },
    { id: "b", total: 100 },
    { id: "c", total: 0 },
  ]);

  assert.equal(plan.balances[0].balanceCents, 10_000);
  assert.equal(plan.balances[1].balanceCents, 0);
  assert.equal(plan.balances[2].balanceCents, -10_000);
  assert.deepEqual(
    plan.transfers.map((transfer) => ({
      from: transfer.from.id,
      to: transfer.to.id,
      amountCents: transfer.amountCents,
    })),
    [{ from: "c", to: "a", amountCents: 10_000 }],
  );
});
