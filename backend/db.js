const { Firestore } = require('@google-cloud/firestore');

// Initialize Firestore. When running in Cloud Run, Google Cloud client libraries 
// automatically detect the environment's project ID and use credentials from 
// Application Default Credentials (ADC).
const db = new Firestore({
  projectId: process.env.GOOGLE_CLOUD_PROJECT || 'inspiring-folio-460016-u4'
});

module.exports = db;
