export function amountInWords(amount: number, currency = "OMR"): string {
  const currencyName = currency.toUpperCase() === "OMR" ? "Omani Rials" : currency;
  if (!Number.isFinite(amount) || amount <= 0) return `Zero ${currencyName} Only`;

  const units = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  function convert(value: number): string {
    if (value < 20) return units[value];
    if (value < 100) return tens[Math.floor(value / 10)] + (value % 10 ? `-${units[value % 10]}` : "");
    if (value < 1000) return `${units[Math.floor(value / 100)]} Hundred${value % 100 ? ` ${convert(value % 100)}` : ""}`;
    if (value < 1000000) return `${convert(Math.floor(value / 1000))} Thousand${value % 1000 ? ` ${convert(value % 1000)}` : ""}`;
    return `${convert(Math.floor(value / 1000000))} Million${value % 1000000 ? ` ${convert(value % 1000000)}` : ""}`;
  }

  let whole = Math.floor(amount);
  let fraction = Math.round((amount - whole) * 1000);
  if (fraction === 1000) {
    whole += 1;
    fraction = 0;
  }
  const wholeWords = whole > 0 ? `${convert(whole)} ${currencyName}` : "";
  const fractionWords = fraction > 0 ? `${whole > 0 ? " and " : ""}${convert(fraction)} Baisa` : "";
  return `${wholeWords || `Zero ${currencyName}`}${fractionWords} Only`;
}
