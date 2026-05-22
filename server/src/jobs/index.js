const trialExpiry     = require('./trialExpiry.job');
const invoiceGenerate = require('./invoiceGenerate.job');

function startAllJobs() {
  trialExpiry.start();
  invoiceGenerate.start();
}

module.exports = { startAllJobs };
