import { roundMoney } from "./money-utils.js";

// Estimate equal-split transfers from the existing contribution totals only.
export function getSettlementPlan(members = []) {
  if (members.length === 0) {
    return { totalCents: 0, balances: [], transfers: [] };
  }

  const totalCents = members.reduce(
    (total, member) => total + roundMoney(member.total),
    0,
  );
  const baseShare = Math.floor(totalCents / members.length);
  const remainder = totalCents % members.length;
  const balances = members.map((member, index) => {
    const shareCents = baseShare + (index < remainder ? 1 : 0);
    const contributedCents = roundMoney(member.total);
    return {
      member,
      contributedCents,
      shareCents,
      balanceCents: contributedCents - shareCents,
    };
  });

  const debtors = balances
    .filter((balance) => balance.balanceCents < 0)
    .map((balance) => ({ ...balance, remainingCents: -balance.balanceCents }));
  const creditors = balances
    .filter((balance) => balance.balanceCents > 0)
    .map((balance) => ({ ...balance, remainingCents: balance.balanceCents }));
  const transfers = [];
  let debtorIndex = 0;
  let creditorIndex = 0;

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];
    const amountCents = Math.min(debtor.remainingCents, creditor.remainingCents);
    if (amountCents > 0) {
      transfers.push({
        from: debtor.member,
        to: creditor.member,
        amountCents,
      });
    }
    debtor.remainingCents -= amountCents;
    creditor.remainingCents -= amountCents;
    if (debtor.remainingCents === 0) debtorIndex += 1;
    if (creditor.remainingCents === 0) creditorIndex += 1;
  }

  return { totalCents, balances, transfers };
}
