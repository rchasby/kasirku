const crypto = require('crypto');

function generateTrackingToken() {
  return crypto.randomBytes(32).toString('hex');
}

function generateOrderNumber(moduleType, sequenceNum) {
  const prefix = {
    laundry: 'LDY',
    bengkel: 'BKL',
    salon:   'SLN',
  }[moduleType] ?? 'ORD';

  return `${prefix}-${String(sequenceNum).padStart(4, '0')}`;
}

module.exports = { generateTrackingToken, generateOrderNumber };
