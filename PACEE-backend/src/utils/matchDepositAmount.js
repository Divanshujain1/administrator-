export const depositRupeesToPaise = (value) => {
  if (typeof value === "string" && !value.trim()) throw new Error("INVALID_DEPOSIT_AMOUNT");
  const rupees = Number(value);
  const paise = rupees * 100;
  if (
    !Number.isFinite(rupees) || rupees < 0 ||
    !Number.isSafeInteger(Math.round(paise)) ||
    Math.abs(paise - Math.round(paise)) > 1e-7
  ) {
    throw new Error("INVALID_DEPOSIT_AMOUNT");
  }
  return Math.round(paise);
};
