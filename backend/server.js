const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { OAuth2Client } = require('google-auth-library');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(cors());
app.use(express.json());

// Google OAuth client ID (from env or fallback)
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '1035987332219-v4q8unldb18q63nqq9vhrshn9097897g.apps.googleusercontent.com';
const client = new OAuth2Client(GOOGLE_CLIENT_ID);

// Authentication Middleware
async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  // Development/Mock Authentication Bypass
  if (process.env.NODE_ENV !== 'production' || token.startsWith('mock-')) {
    if (token === 'mock-donor-123') {
      req.user = {
        uid: 'mock-donor-123',
        email: 'donor@gmail.com',
        displayName: 'John the Donor',
        photoURL: 'https://api.dicebear.com/7.x/avataaars/svg?seed=John',
      };
      return next();
    } else if (token === 'mock-receiver-123') {
      req.user = {
        uid: 'mock-receiver-123',
        email: 'receiver@gmail.com',
        displayName: 'Mary the Receiver',
        photoURL: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Mary',
      };
      return next();
    } else if (token.startsWith('mock-google-')) {
      const parts = token.split('-');
      const uid = parts.slice(2).join('-');
      req.user = {
        uid: uid,
        email: `${uid}@gmail.com`,
        displayName: uid.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
        photoURL: `https://api.dicebear.com/7.x/avataaars/svg?seed=${uid}`,
      };
      return next();
    }
  }

  try {
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    req.user = {
      uid: payload.sub,
      email: payload.email,
      displayName: payload.name,
      photoURL: payload.picture,
    };
    next();
  } catch (err) {
    console.error('Token verification failed:', err);
    res.status(403).json({ error: 'Invalid or expired token' });
  }
}

// Ensure user role profile is loaded
async function attachUserRole(req, res, next) {
  try {
    const userRef = db.collection('users').doc(req.user.uid);
    const doc = await userRef.get();
    
    if (doc.exists) {
      req.userProfile = doc.data();
    } else {
      req.userProfile = null; // Needs registration
    }
    next();
  } catch (err) {
    console.error('Error fetching user profile:', err);
    res.status(500).json({ error: 'Database error fetching profile' });
  }
}

// API Endpoints

// 1. Auth & Profiles
app.post('/api/auth/login', authenticateToken, attachUserRole, async (req, res) => {
  if (req.userProfile) {
    res.json({ registered: true, user: { ...req.user, ...req.userProfile } });
  } else {
    // Return payload so frontend knows user info but knows they need to pick a role
    res.json({ registered: false, user: req.user });
  }
});

app.post('/api/auth/register', authenticateToken, async (req, res) => {
  const { role } = req.body;
  
  if (!role || !['donor', 'receiver'].includes(role)) {
    return res.status(400).json({ error: 'Valid role is required (donor or receiver)' });
  }

  try {
    const userRef = db.collection('users').doc(req.user.uid);
    const doc = await userRef.get();

    if (doc.exists) {
      return res.json(doc.data());
    }

    const userData = {
      uid: req.user.uid,
      email: req.user.email,
      displayName: req.user.displayName,
      photoURL: req.user.photoURL,
      role: role,
      points: role === 'donor' ? 10 : 0, // 10 starter points for donors
      createdAt: new Date().toISOString(),
    };

    await userRef.set(userData);
    res.status(201).json(userData);
  } catch (err) {
    console.error('Registration failed:', err);
    res.status(500).json({ error: 'Failed to register user' });
  }
});

// 2. Donations
app.post('/api/donations', authenticateToken, attachUserRole, async (req, res) => {
  if (!req.userProfile || req.userProfile.role !== 'donor') {
    return res.status(403).json({ error: 'Only donors can create donations' });
  }

  const { title, description, quantity, pickupAddress, expiryTime } = req.body;

  if (!title || !quantity || !pickupAddress) {
    return res.status(400).json({ error: 'Title, quantity, and pickup address are required' });
  }

  try {
    const donationRef = db.collection('donations').doc();
    const donationData = {
      id: donationRef.id,
      donorId: req.user.uid,
      donorName: req.user.displayName,
      donorPhoto: req.user.photoURL,
      title,
      description: description || '',
      quantity,
      pickupAddress,
      expiryTime: expiryTime || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24hr default
      status: 'available',
      createdAt: new Date().toISOString(),
    };

    await donationRef.set(donationData);

    // Reward points to donor
    const userRef = db.collection('users').doc(req.user.uid);
    await db.runTransaction(async (transaction) => {
      const sfDoc = await transaction.get(userRef);
      if (!sfDoc.exists) return;
      const newPoints = (sfDoc.data().points || 0) + 15; // +15 points for donation listing
      transaction.update(userRef, { points: newPoints });
    });

    res.status(201).json(donationData);
  } catch (err) {
    console.error('Failed to create donation:', err);
    res.status(500).json({ error: 'Database error creating donation' });
  }
});

app.get('/api/donations', authenticateToken, attachUserRole, async (req, res) => {
  try {
    const { status, roleFilter } = req.query;
    let query = db.collection('donations');

    if (status) {
      query = query.where('status', '==', status);
    }

    if (roleFilter === 'my-donations' && req.userProfile.role === 'donor') {
      query = query.where('donorId', '==', req.user.uid);
    } else if (roleFilter === 'my-claims' && req.userProfile.role === 'receiver') {
      query = query.where('receiverId', '==', req.user.uid);
    }

    const snapshot = await query.orderBy('createdAt', 'desc').get();
    const donations = [];
    snapshot.forEach(doc => {
      donations.push(doc.data());
    });

    res.json(donations);
  } catch (err) {
    console.error('Failed to retrieve donations:', err);
    res.status(500).json({ error: 'Database error retrieving donations' });
  }
});

app.post('/api/donations/:id/claim', authenticateToken, attachUserRole, async (req, res) => {
  if (!req.userProfile || req.userProfile.role !== 'receiver') {
    return res.status(403).json({ error: 'Only recipients can claim donations' });
  }

  const donationId = req.params.id;

  try {
    const donationRef = db.collection('donations').doc(donationId);
    
    const result = await db.runTransaction(async (transaction) => {
      const doc = await transaction.get(donationRef);
      if (!doc.exists) {
        throw new Error('Donation not found');
      }

      const data = doc.data();
      if (data.status !== 'available') {
        throw new Error('Donation already claimed or unavailable');
      }

      transaction.update(donationRef, {
        status: 'claimed',
        receiverId: req.user.uid,
        receiverName: req.user.displayName,
        receiverPhoto: req.user.photoURL,
        claimedAt: new Date().toISOString()
      });

      return { ...data, status: 'claimed', receiverId: req.user.uid, receiverName: req.user.displayName };
    });

    res.json(result);
  } catch (err) {
    console.error('Failed to claim donation:', err);
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/donations/:id/complete', authenticateToken, attachUserRole, async (req, res) => {
  const donationId = req.params.id;

  try {
    const donationRef = db.collection('donations').doc(donationId);
    const doc = await donationRef.get();

    if (!doc.exists) {
      return res.status(404).json({ error: 'Donation not found' });
    }

    const data = doc.data();
    if (data.status !== 'claimed') {
      return res.status(400).json({ error: 'Only claimed donations can be completed' });
    }

    // Check if user is either the donor or receiver of this item
    if (data.donorId !== req.user.uid && data.receiverId !== req.user.uid) {
      return res.status(403).json({ error: 'Unauthorized to update this donation' });
    }

    await donationRef.update({
      status: 'completed',
      completedAt: new Date().toISOString()
    });

    // Reward additional points to donor for a successful handover (+50 points!)
    const donorUserRef = db.collection('users').doc(data.donorId);
    await db.runTransaction(async (transaction) => {
      const sfDoc = await transaction.get(donorUserRef);
      if (!sfDoc.exists) return;
      const newPoints = (sfDoc.data().points || 0) + 50;
      transaction.update(donorUserRef, { points: newPoints });
    });

    res.json({ id: donationId, status: 'completed' });
  } catch (err) {
    console.error('Failed to complete donation:', err);
    res.status(500).json({ error: 'Database error completing donation' });
  }
});

// 3. Leaderboard
app.get('/api/leaderboard', authenticateToken, async (req, res) => {
  try {
    // Fetch users sorted by points. Only donors have meaningful points.
    // Querying on points ensures we fetch the active gamified donors.
    const snapshot = await db.collection('users')
      .where('role', '==', 'donor')
      .orderBy('points', 'desc')
      .limit(10)
      .get();

    const leaderboard = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      leaderboard.push({
        uid: data.uid,
        displayName: data.displayName,
        photoURL: data.photoURL,
        points: data.points || 0,
        createdAt: data.createdAt,
      });
    });

    res.json(leaderboard);
  } catch (err) {
    console.error('Failed to fetch leaderboard:', err);
    // Fallback in-memory sorting of users to avoid composite index requirements
    try {
      const snapshot = await db.collection('users').get();
      const leaderboard = [];
      snapshot.forEach(doc => {
        const data = doc.data();
        if (data.role === 'donor') {
          leaderboard.push({
            uid: data.uid,
            displayName: data.displayName,
            photoURL: data.photoURL,
            points: data.points || 0,
            createdAt: data.createdAt,
          });
        }
      });
      leaderboard.sort((a, b) => b.points - a.points);
      res.json(leaderboard.slice(0, 10));
    } catch (fallbackErr) {
      console.error('Fallback leaderboard failed:', fallbackErr);
      res.status(500).json({ error: 'Database error retrieving leaderboard' });
    }
  }
});

// Serve frontend static files in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'public')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
  });
}

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});
