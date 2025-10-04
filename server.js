const express = require('express');
const cors = require('cors');
const admin = require('firebase-admin');
const path = require('path');

// Load environment variables
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3004;

// Middleware
// app.use(cors());
app.use(cors({
  origin: 'https://spaceinvaders.deewhy.ovh/'
}));
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// Initialize Firebase Admin SDK
const serviceAccount = {
  type: "service_account",
  project_id: process.env.FIREBASE_PROJECT_ID,
  private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
  private_key: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
  client_email: process.env.FIREBASE_CLIENT_EMAIL,
  client_id: process.env.FIREBASE_CLIENT_ID,
  auth_uri: "https://accounts.google.com/o/oauth2/auth",
  token_uri: "https://oauth2.googleapis.com/token",
  auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
  client_x509_cert_url: process.env.FIREBASE_CLIENT_CERT_URL
};

try {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL: `https://${process.env.FIREBASE_PROJECT_ID}.firebaseio.com`
  });
  
  console.log('Firebase Admin SDK initialized successfully');
} catch (error) {
  console.error('Error initializing Firebase:', error);
}

const db = admin.firestore();

// API Routes
app.get('/api/scores', async (req, res) => {
  try {
    const scoresRef = db.collection('highscores').orderBy('score', 'desc').limit(10);
    const snapshot = await scoresRef.get();
    
    const scores = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      scores.push({
        id: doc.id,
        name: data.name || 'ANON',
        score: data.score,
        level: data.level || 1,
        timestamp: data.timestamp ? data.timestamp.toDate().toISOString() : new Date().toISOString()
      });
    });
    
    res.json({
      success: true,
      data: scores
    });
  } catch (error) {
    console.error('Error fetching scores:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch scores'
    });
  }
});

app.post('/api/scores', async (req, res) => {
  try {
    const { name, score, level } = req.body;
    
    if (!score || typeof score !== 'number') {
      return res.status(400).json({
        success: false,
        error: 'Score is required and must be a number'
      });
    }
    
    const scoreData = {
      name: (name || 'ANON').substring(0, 8).toUpperCase(),
      score: score,
      level: level || 1,
      timestamp: admin.firestore.FieldValue.serverTimestamp()
    };
    
    const docRef = await db.collection('highscores').add(scoreData);
    
    res.json({
      success: true,
      message: 'Score submitted successfully',
      id: docRef.id
    });
  } catch (error) {
    console.error('Error submitting score:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to submit score'
    });
  }
});

// Serve the main HTML file
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Space Invaders server running on port ${PORT}`);
});

module.exports = app;
