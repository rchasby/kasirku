const https = require('https');

function sendWhatsApp(target, message) {
  const apiKey = process.env.FONNTE_API_KEY;
  if (!apiKey || !target) return Promise.resolve();

  const phone = target.replace(/^0/, '62').replace(/\D/g, '');
  const body  = JSON.stringify({ target: phone, message, countryCode: '62' });

  return new Promise((resolve) => {
    const req = https.request({
      hostname: 'api.fonnte.com',
      path:     '/send',
      method:   'POST',
      headers:  { Authorization: apiKey, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
    }, (res) => {
      res.resume();
      resolve();
    });
    req.on('error', () => resolve());
    req.write(body);
    req.end();
  });
}

module.exports = { sendWhatsApp };
