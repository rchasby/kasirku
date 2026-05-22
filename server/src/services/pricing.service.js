function calculateSubtotal(pricingType, unitPrice, quantity) {
  if (pricingType === 'flat') return parseFloat(Number(unitPrice).toFixed(2));
  return parseFloat((Number(unitPrice) * Number(quantity)).toFixed(2));
}

module.exports = { calculateSubtotal };
