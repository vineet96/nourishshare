import React, { useState, useEffect } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import confetti from 'canvas-confetti';
import { 
  Heart, 
  MapPin, 
  Clock, 
  Gift, 
  Trophy, 
  User, 
  Compass, 
  LogOut, 
  PlusCircle, 
  TrendingUp, 
  CheckCircle, 
  Moon, 
  Sun, 
  ShoppingBag,
  Layers,
  AlertCircle
} from 'lucide-react';

// For local testing, we can define the API URL
const API_BASE_URL = window.location.origin.includes('localhost') || window.location.origin.includes('127.0.0.1')
  ? 'http://localhost:8080'
  : window.location.origin;

function App() {
  // Theme state
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');
  
  // Auth states
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')) || null);
  const [registered, setRegistered] = useState(localStorage.getItem('registered') === 'true');
  const [roleSelection, setRoleSelection] = useState(null); // 'donor' or 'receiver'

  // Application data states
  const [donations, setDonations] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [activeTab, setActiveTab] = useState(''); // set based on role
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    quantity: '',
    pickupAddress: '',
    expiryTime: ''
  });

  // Apply Theme
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.add('light-theme');
    } else {
      root.classList.remove('light-theme');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Set default tabs based on role
  useEffect(() => {
    if (user && registered) {
      setActiveTab(user.role === 'donor' ? 'post-donation' : 'available-feed');
    }
  }, [user, registered]);

  // Toast helper
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // Fetch data
  const fetchDonations = async () => {
    if (!token) return;
    try {
      let url = `${API_BASE_URL}/api/donations`;
      if (user.role === 'donor' && activeTab === 'my-donations') {
        url += '?roleFilter=my-donations';
      } else if (user.role === 'receiver' && activeTab === 'my-claims') {
        url += '?roleFilter=my-claims';
      } else if (user.role === 'receiver' && activeTab === 'available-feed') {
        url += '?status=available';
      }
      
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setDonations(data);
      }
    } catch (err) {
      console.error('Error fetching donations:', err);
    }
  };

  const fetchLeaderboard = async () => {
    if (!token) return;
    try {
      const response = await fetch(`${API_BASE_URL}/api/leaderboard`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setLeaderboard(data);
      }
    } catch (err) {
      console.error('Error fetching leaderboard:', err);
    }
  };

  // Refresh feed when tabs or role changes
  useEffect(() => {
    if (token && user && registered) {
      fetchDonations();
      fetchLeaderboard();
    }
  }, [token, activeTab, registered]);

  // Handle Google Login response
  const handleGoogleSuccess = async (credentialResponse) => {
    setLoading(true);
    const googleToken = credentialResponse.credential;
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${googleToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Server authentication failed');
      }

      const result = await response.json();
      setToken(googleToken);
      localStorage.setItem('token', googleToken);

      if (result.registered) {
        setUser(result.user);
        setRegistered(true);
        localStorage.setItem('user', JSON.stringify(result.user));
        localStorage.setItem('registered', 'true');
        showToast(`Welcome back, ${result.user.displayName}!`);
      } else {
        // User authenticated but not registered (no role yet)
        setUser(result.user);
        setRegistered(false);
        localStorage.setItem('user', JSON.stringify(result.user));
        localStorage.setItem('registered', 'false');
      }
    } catch (err) {
      console.error(err);
      showToast('Authentication failed. Check backend connection.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Mock login for easy offline/local testing
  const handleMockLogin = async (mockRole) => {
    setLoading(true);
    const mockToken = mockRole === 'donor' ? 'mock-donor-123' : 'mock-receiver-123';
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${mockToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Mock authentication failed');
      }

      const result = await response.json();
      setToken(mockToken);
      localStorage.setItem('token', mockToken);

      if (result.registered) {
        setUser(result.user);
        setRegistered(true);
        localStorage.setItem('user', JSON.stringify(result.user));
        localStorage.setItem('registered', 'true');
        showToast(`Logged in as ${result.user.displayName} (Mock)!`);
      } else {
        setUser(result.user);
        setRegistered(false);
        localStorage.setItem('user', JSON.stringify(result.user));
        localStorage.setItem('registered', 'false');
      }
    } catch (err) {
      console.error(err);
      // Fallback local mock when server is offline
      const localMockUser = mockRole === 'donor' 
        ? { uid: 'mock-donor-123', email: 'donor@gmail.com', displayName: 'John (Local Mock Donor)', photoURL: 'https://api.dicebear.com/7.x/avataaars/svg?seed=John', role: 'donor', points: 120 }
        : { uid: 'mock-receiver-123', email: 'receiver@gmail.com', displayName: 'Mary (Local Mock Recipient)', photoURL: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Mary', role: 'receiver' };
      
      setToken(mockToken);
      setUser(localMockUser);
      setRegistered(true);
      localStorage.setItem('token', mockToken);
      localStorage.setItem('user', JSON.stringify(localMockUser));
      localStorage.setItem('registered', 'true');
      showToast('Running in local-only demo mode (Backend Offline)', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Complete registration by selecting role
  const handleRegister = async () => {
    if (!roleSelection) {
      showToast('Please choose a role first', 'error');
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ role: roleSelection })
      });

      if (response.ok) {
        const registeredUser = await response.json();
        const fullUser = { ...user, ...registeredUser };
        setUser(fullUser);
        setRegistered(true);
        localStorage.setItem('user', JSON.stringify(fullUser));
        localStorage.setItem('registered', 'true');
        showToast('Profile completed successfully!');
        if (roleSelection === 'donor') {
          confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
        }
      } else {
        throw new Error('Registration failed');
      }
    } catch (err) {
      console.error(err);
      // Fallback offline
      const fallbackUser = { ...user, role: roleSelection, points: roleSelection === 'donor' ? 10 : 0 };
      setUser(fallbackUser);
      setRegistered(true);
      localStorage.setItem('user', JSON.stringify(fallbackUser));
      localStorage.setItem('registered', 'true');
      showToast('Saved profile locally.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Logout
  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setRegistered(false);
    setRoleSelection(null);
    setDonations([]);
    setLeaderboard([]);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('registered');
    showToast('Logged out successfully.');
  };

  // Handle donation form submit
  const handleDonationSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title || !formData.quantity || !formData.pickupAddress) {
      showToast('Please fill out all required fields', 'error');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/donations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        const result = await response.json();
        showToast('Donation listed! +15 Points Earned! 🎉');
        
        // Trigger satisfying rewards animation
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.7 },
          colors: ['#10b981', '#34d399', '#f59e0b']
        });

        // Reset form
        setFormData({
          title: '',
          description: '',
          quantity: '',
          pickupAddress: '',
          expiryTime: ''
        });

        // Update local stats and details
        if (user.role === 'donor') {
          setUser(prev => ({ ...prev, points: (prev.points || 0) + 15 }));
          localStorage.setItem('user', JSON.stringify({ ...user, points: (user.points || 0) + 15 }));
          setActiveTab('my-donations');
        }
      } else {
        throw new Error('Failed to create donation');
      }
    } catch (err) {
      console.error(err);
      showToast('Error listing donation. Saved locally in offline demo.', 'error');
      
      // Fallback offline
      const mockDonation = {
        id: 'mock-' + Math.random().toString(36).substr(2, 9),
        donorId: user.uid,
        donorName: user.displayName,
        donorPhoto: user.photoURL,
        ...formData,
        status: 'available',
        createdAt: new Date().toISOString()
      };
      setDonations([mockDonation, ...donations]);
      setUser(prev => ({ ...prev, points: (prev.points || 0) + 15 }));
      setActiveTab('my-donations');
    }
  };

  // Handle claiming a donation
  const handleClaim = async (donationId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/donations/${donationId}/claim`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        showToast('Food claimed! Go and pick it up! 🚗');
        fetchDonations();
      } else {
        const errData = await response.json();
        showToast(errData.error || 'Claim failed', 'error');
      }
    } catch (err) {
      console.error(err);
      // Offline fallback
      setDonations(prev => prev.map(d => d.id === donationId ? { ...d, status: 'claimed', receiverId: user.uid, receiverName: user.displayName } : d));
      showToast('Claimed item (Local Demo).', 'error');
    }
  };

  // Handle completing a donation pickup
  const handleComplete = async (donationId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/donations/${donationId}/complete`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        showToast('Donation completed successfully! +50 Points awarded to Donor! 🌟');
        confetti({
          particleCount: 150,
          spread: 80,
          colors: ['#3b82f6', '#10b981', '#ffd700']
        });
        fetchDonations();
        
        // If current user is donor, reward them locally
        const donationItem = donations.find(d => d.id === donationId);
        if (donationItem && donationItem.donorId === user.uid) {
          setUser(prev => ({ ...prev, points: (prev.points || 0) + 50 }));
          localStorage.setItem('user', JSON.stringify({ ...user, points: (user.points || 0) + 50 }));
        }
      } else {
        showToast('Failed to complete', 'error');
      }
    } catch (err) {
      console.error(err);
      // Offline fallback
      setDonations(prev => prev.map(d => d.id === donationId ? { ...d, status: 'completed' } : d));
      showToast('Marked as complete (Local Demo).', 'error');
      
      const donationItem = donations.find(d => d.id === donationId);
      if (donationItem && donationItem.donorId === user.uid) {
        setUser(prev => ({ ...prev, points: (prev.points || 0) + 50 }));
      }
    }
  };

  return (
    <div className="app-container">
      {/* Toast Notification */}
      {toast && (
        <div className="toast" style={{ borderLeftColor: toast.type === 'error' ? '#ef4444' : 'var(--primary)' }}>
          {toast.type === 'error' ? <AlertCircle size={18} color="#ef4444" /> : <CheckCircle size={18} color="var(--primary)" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Navigation */}
      <nav className="navbar">
        <div className="container nav-container">
          <a href="#" className="logo" onClick={(e) => { e.preventDefault(); }}>
            <Heart fill="currentColor" size={24} style={{ fill: 'var(--primary)' }} />
            <span>NourishShare</span>
          </a>
          
          <div className="nav-links">
            <button 
              className="btn btn-secondary btn-sm" 
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              title="Toggle Theme"
              style={{ padding: '8px' }}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {user && (
              <div className="nav-user">
                <span className="leaderboard-name" style={{ fontWeight: '700' }}>{user.displayName}</span>
                <img src={user.photoURL} alt={user.displayName} className="avatar" />
                <button className="btn btn-danger btn-sm" onClick={handleLogout}>
                  <LogOut size={16} />
                  <span style={{ display: 'none' }} className="responsive-hide">Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Main Container */}
      {!token ? (
        // 1. Auth Page
        <div className="auth-page">
          <div className="auth-bg-glow"></div>
          <div className="auth-card">
            <div style={{ display: 'inline-flex', padding: '16px', background: 'rgba(16, 185, 129, 0.08)', borderRadius: '50%', color: 'var(--primary)', marginBottom: '24px' }}>
              <Heart size={48} fill="currentColor" />
            </div>
            <h1 className="auth-title">End Hunger, Together</h1>
            <p className="auth-subtitle">
              Join NourishShare to donate surplus fresh food to charities, shelters, and families in need, or claim available nearby food donations.
            </p>
            
            <div className="google-btn-wrapper">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => showToast('Google Sign-In failed', 'error')}
                theme={theme === 'dark' ? 'filled_blue' : 'outline'}
                shape="pill"
                size="large"
              />
            </div>

            <div style={{ margin: '24px 0', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-dark)' }}></div>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600' }}>DEMO QUICK ACCESS</span>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-dark)' }}></div>
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button className="btn btn-primary btn-sm" onClick={() => handleMockLogin('donor')}>
                <Gift size={16} /> As Donor
              </button>
              <button className="btn btn-secondary btn-sm" style={{ background: 'rgba(245, 158, 11, 0.1)', borderColor: 'rgba(245, 158, 11, 0.2)', color: 'var(--secondary)' }} onClick={() => handleMockLogin('receiver')}>
                <Compass size={16} /> As Recipient
              </button>
            </div>
          </div>
        </div>
      ) : !registered ? (
        // 2. Role Selection Page
        <div className="auth-page">
          <div className="auth-bg-glow"></div>
          <div className="auth-card" style={{ maxWidth: '600px' }}>
            <h2 className="auth-title" style={{ fontSize: '28px' }}>Choose Your Role</h2>
            <p className="auth-subtitle">
              Select how you would like to interact with the platform. You can change this profile later if needed.
            </p>

            <div className="role-selection-grid">
              <div 
                className={`role-card ${roleSelection === 'donor' ? 'selected' : ''}`}
                onClick={() => setRoleSelection('donor')}
              >
                <div style={{ padding: '12px', background: 'rgba(16, 185, 129, 0.08)', borderRadius: '50%' }}>
                  <Gift className="role-icon" />
                </div>
                <div className="role-name">I am a Donor</div>
                <p className="role-desc">Restaurants, markets, and individuals looking to share extra food and earn recognition points.</p>
              </div>

              <div 
                className={`role-card ${roleSelection === 'receiver' ? 'selected' : ''}`}
                onClick={() => setRoleSelection('receiver')}
              >
                <div style={{ padding: '12px', background: 'rgba(245, 158, 11, 0.08)', borderRadius: '50%' }}>
                  <Compass className="role-icon" style={{ color: 'var(--secondary)' }} />
                </div>
                <div className="role-name">I am a Receiver</div>
                <p className="role-desc">Food pantries, shelters, community centers, and families looking to receive food donations.</p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', marginTop: '32px' }}>
              <button className="btn btn-secondary" onClick={handleLogout}>Back</button>
              <button className="btn btn-primary" onClick={handleRegister} disabled={loading}>
                {loading ? 'Setting up...' : 'Get Started'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        // 3. Main Dashboard View
        <div className="dashboard-layout">
          {/* Hero Section with stats */}
          <div className="dashboard-hero">
            <div className="container">
              <div className="hero-flex">
                <div>
                  <h1 className="hero-title">
                    Hello, {user.displayName}!
                  </h1>
                  <p className="hero-subtitle">
                    {user.role === 'donor' 
                      ? 'Thank you for making our community food-secure. Every donation counts!' 
                      : 'Browse and claim nutritious surplus food available near you.'}
                  </p>
                </div>
                
                {user.role === 'donor' && (
                  <div className="stat-card" style={{ padding: '16px 24px', background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(245, 158, 11, 0.1) 100%)', borderWidth: '1.5px', borderColor: 'var(--primary)' }}>
                    <Trophy size={32} color="var(--secondary)" fill="var(--secondary)" />
                    <div className="stat-info">
                      <span className="stat-value" style={{ color: 'var(--secondary)' }}>{user.points || 0}</span>
                      <span className="stat-label" style={{ fontWeight: '700', textTransform: 'uppercase' }}>Donor Points</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Stats Grid */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon-wrapper primary">
                    <Heart size={24} fill="currentColor" />
                  </div>
                  <div className="stat-info">
                    <span className="stat-value">{user.role === 'donor' ? donations.length : donations.filter(d => d.status === 'available').length}</span>
                    <span className="stat-label">{user.role === 'donor' ? 'My Listings' : 'Available Food'}</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon-wrapper secondary">
                    <ShoppingBag size={24} />
                  </div>
                  <div className="stat-info">
                    <span className="stat-value">
                      {user.role === 'donor' 
                        ? donations.filter(d => d.status === 'claimed').length 
                        : donations.filter(d => d.status === 'claimed' && d.receiverId === user.uid).length}
                    </span>
                    <span className="stat-label">Claimed Items</span>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon-wrapper info">
                    <CheckCircle size={24} />
                  </div>
                  <div className="stat-info">
                    <span className="stat-value">
                      {user.role === 'donor' 
                        ? donations.filter(d => d.status === 'completed').length 
                        : donations.filter(d => d.status === 'completed' && d.receiverId === user.uid).length}
                    </span>
                    <span className="stat-label">Handed Over</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Main Workspace grid */}
          <div className="container">
            <div className="main-content-grid">
              
              {/* Left Column: Feed and Forms */}
              <div className="section-card">
                
                {/* DONOR FLOW */}
                {user.role === 'donor' && (
                  <>
                    <div className="tab-switcher">
                      <button 
                        className={`tab-btn ${activeTab === 'post-donation' ? 'active' : ''}`}
                        onClick={() => setActiveTab('post-donation')}
                      >
                        <PlusCircle size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                        Post a Donation
                      </button>
                      <button 
                        className={`tab-btn ${activeTab === 'my-donations' ? 'active' : ''}`}
                        onClick={() => {
                          setActiveTab('my-donations');
                          fetchDonations();
                        }}
                      >
                        <Layers size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                        My Donation History
                      </button>
                    </div>

                    {activeTab === 'post-donation' ? (
                      <form onSubmit={handleDonationSubmit}>
                        <div className="section-header">
                          <h2 className="section-title">
                            <Gift size={20} color="var(--primary)" /> Share Excess Food
                          </h2>
                        </div>

                        <div className="form-group">
                          <label className="form-label">Food Title/Item *</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="e.g. 5 Boxes of Surplus Veggie Pizzas"
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            required
                          />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                          <div className="form-group">
                            <label className="form-label">Quantity / Portions *</label>
                            <input 
                              type="text" 
                              className="form-input" 
                              placeholder="e.g. 20-25 servings"
                              value={formData.quantity}
                              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                              required
                            />
                          </div>

                          <div className="form-group">
                            <label className="form-label">Best Before / Expiry Time</label>
                            <input 
                              type="datetime-local" 
                              className="form-input" 
                              value={formData.expiryTime}
                              onChange={(e) => setFormData({ ...formData, expiryTime: e.target.value })}
                            />
                          </div>
                        </div>

                        <div className="form-group">
                          <label className="form-label">Pick-up Address *</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="e.g. 104 Main Street, Gourmet Pizza Parlor"
                            value={formData.pickupAddress}
                            onChange={(e) => setFormData({ ...formData, pickupAddress: e.target.value })}
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label className="form-label">Special Instructions / Description</label>
                          <textarea 
                            className="form-input" 
                            placeholder="e.g. Warm and boxed. Must pick up from the back alley entrance. Please bring a cooling bag."
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                          ></textarea>
                        </div>

                        <div style={{ textAlign: 'right', marginTop: '12px' }}>
                          <button type="submit" className="btn btn-primary">
                            <PlusCircle size={18} />
                            Publish Listing (+15 Pts)
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <div className="section-header">
                          <h2 className="section-title">
                            <Layers size={20} color="var(--primary)" /> My Active Listings
                          </h2>
                          <button className="btn btn-secondary btn-sm" onClick={fetchDonations}>Refresh</button>
                        </div>

                        {donations.length === 0 ? (
                          <div className="empty-state">
                            <Heart className="empty-icon" />
                            <p>You haven't listed any food items yet.</p>
                            <button className="btn btn-primary btn-sm" onClick={() => setActiveTab('post-donation')}>Create a Listing</button>
                          </div>
                        ) : (
                          <div className="donations-feed">
                            {donations.map((item) => (
                              <div key={item.id} className="donation-item">
                                <div className="donation-top">
                                  <span className="donation-title">{item.title}</span>
                                  <span className={`donation-badge badge-${item.status}`}>
                                    {item.status}
                                  </span>
                                </div>
                                
                                {item.description && <p className="donation-desc">{item.description}</p>}
                                
                                <div className="donation-details-row">
                                  <div className="detail-item">
                                    <ShoppingBag className="detail-icon" />
                                    <span>Quantity: {item.quantity}</span>
                                  </div>
                                  <div className="detail-item">
                                    <MapPin className="detail-icon" />
                                    <span>{item.pickupAddress}</span>
                                  </div>
                                  <div className="detail-item">
                                    <Clock className="detail-icon" />
                                    <span>Expires: {new Date(item.expiryTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                  </div>
                                </div>

                                {item.status === 'claimed' && (
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-dark)', paddingTop: '16px', marginTop: '4px' }}>
                                    <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                                      Claimed by <strong>{item.receiverName}</strong>
                                    </span>
                                    <button 
                                      className="btn btn-primary btn-sm"
                                      onClick={() => handleComplete(item.id)}
                                    >
                                      <CheckCircle size={14} /> Confirm Handover (+50 pts)
                                    </button>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </>
                )}

                {/* RECIPIENT FLOW */}
                {user.role === 'receiver' && (
                  <>
                    <div className="tab-switcher">
                      <button 
                        className={`tab-btn ${activeTab === 'available-feed' ? 'active' : ''}`}
                        onClick={() => {
                          setActiveTab('available-feed');
                          fetchDonations();
                        }}
                      >
                        <Compass size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                        Available Nearby Food
                      </button>
                      <button 
                        className={`tab-btn ${activeTab === 'my-claims' ? 'active' : ''}`}
                        onClick={() => {
                          setActiveTab('my-claims');
                          fetchDonations();
                        }}
                      >
                        <Layers size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                        My Claimed Bags
                      </button>
                    </div>

                    {activeTab === 'available-feed' ? (
                      <>
                        <div className="section-header">
                          <h2 className="section-title">
                            <Compass size={20} color="var(--primary)" /> Fresh Surplus Feed
                          </h2>
                          <button className="btn btn-secondary btn-sm" onClick={fetchDonations}>Refresh</button>
                        </div>

                        {donations.length === 0 ? (
                          <div className="empty-state">
                            <Compass className="empty-icon" />
                            <p>No food listings are available nearby right now. Please check back later!</p>
                          </div>
                        ) : (
                          <div className="donations-feed">
                            {donations.map((item) => (
                              <div key={item.id} className="donation-item">
                                <div className="donation-top">
                                  <div>
                                    <span className="donation-title">{item.title}</span>
                                    <div className="donation-meta" style={{ marginTop: '6px' }}>
                                      <img src={item.donorPhoto} className="donor-avatar" alt={item.donorName} />
                                      <span className="donor-name">by {item.donorName}</span>
                                    </div>
                                  </div>
                                  <button 
                                    className="btn btn-primary btn-sm"
                                    onClick={() => handleClaim(item.id)}
                                  >
                                    Claim Food
                                  </button>
                                </div>

                                {item.description && <p className="donation-desc">{item.description}</p>}

                                <div className="donation-details-row">
                                  <div className="detail-item">
                                    <ShoppingBag className="detail-icon" />
                                    <span>Quantity: {item.quantity}</span>
                                  </div>
                                  <div className="detail-item">
                                    <MapPin className="detail-icon" />
                                    <span>Address: {item.pickupAddress}</span>
                                  </div>
                                  <div className="detail-item">
                                    <Clock className="detail-icon" />
                                    <span>Expiry: {new Date(item.expiryTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <div className="section-header">
                          <h2 className="section-title">
                            <Layers size={20} color="var(--primary)" /> My Claimed Handovers
                          </h2>
                          <button className="btn btn-secondary btn-sm" onClick={fetchDonations}>Refresh</button>
                        </div>

                        {donations.length === 0 ? (
                          <div className="empty-state">
                            <ShoppingBag className="empty-icon" />
                            <p>You haven't claimed any donations yet.</p>
                            <button className="btn btn-primary btn-sm" onClick={() => setActiveTab('available-feed')}>Browse Available Food</button>
                          </div>
                        ) : (
                          <div className="donations-feed">
                            {donations.map((item) => (
                              <div key={item.id} className="donation-item">
                                <div className="donation-top">
                                  <div>
                                    <span className="donation-title">{item.title}</span>
                                    <div className="donation-meta" style={{ marginTop: '6px' }}>
                                      <img src={item.donorPhoto} className="donor-avatar" alt={item.donorName} />
                                      <span className="donor-name">Donor: {item.donorName}</span>
                                    </div>
                                  </div>
                                  <span className={`donation-badge badge-${item.status}`}>
                                    {item.status}
                                  </span>
                                </div>

                                {item.description && <p className="donation-desc">{item.description}</p>}

                                <div className="donation-details-row">
                                  <div className="detail-item">
                                    <ShoppingBag className="detail-icon" />
                                    <span>Quantity: {item.quantity}</span>
                                  </div>
                                  <div className="detail-item">
                                    <MapPin className="detail-icon" />
                                    <span>Pickup: {item.pickupAddress}</span>
                                  </div>
                                  <div className="detail-item">
                                    <Clock className="detail-icon" />
                                    <span>Expires: {new Date(item.expiryTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                  </div>
                                </div>

                                {item.status === 'claimed' && (
                                  <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--border-dark)', paddingTop: '16px', marginTop: '4px' }}>
                                    <button 
                                      className="btn btn-secondary btn-sm"
                                      style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)', color: 'var(--primary)' }}
                                      onClick={() => handleComplete(item.id)}
                                    >
                                      <CheckCircle size={14} style={{ marginRight: '6px' }} /> Confirm I Picked It Up
                                    </button>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </>
                )}

              </div>

              {/* Right Column: Leaderboard / Community Impact */}
              <div className="section-card">
                <div className="section-header">
                  <h2 className="section-title">
                    <Trophy size={20} color="var(--secondary)" /> Donor Leaderboard
                  </h2>
                  <button className="btn btn-secondary btn-sm" style={{ padding: '4px 8px' }} onClick={fetchLeaderboard}>
                    <TrendingUp size={14} />
                  </button>
                </div>

                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: '1.4', textAlign: 'left' }}>
                  Top community champions sharing surplus food. Earn points for publishing and handover completion.
                </p>

                {leaderboard.length === 0 ? (
                  <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                    No points recorded yet. Be the first!
                  </div>
                ) : (
                  <div className="leaderboard-list">
                    {leaderboard.map((item, index) => {
                      const rank = index + 1;
                      return (
                        <div key={item.uid} className="leaderboard-row">
                          <div className="leaderboard-rank-profile">
                            <span className={`rank-badge rank-${rank <= 3 ? rank : 'other'}`}>
                              {rank}
                            </span>
                            <img src={item.photoURL} alt={item.displayName} className="leaderboard-avatar" />
                            <span className="leaderboard-name">{item.displayName}</span>
                          </div>
                          <span className="leaderboard-points">
                            {item.points} <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>pts</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
                
                <div style={{ marginTop: '24px', background: 'rgba(255, 255, 255, 0.02)', padding: '16px', borderRadius: '8px', border: '1px solid var(--border-dark)', textAlign: 'left' }}>
                  <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Gift size={16} color="var(--primary)" /> How to Earn Points
                  </h3>
                  <ul style={{ paddingLeft: '16px', fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <li>Create new food listing: <strong>+15 points</strong></li>
                    <li>Successful food handover: <strong>+50 points</strong></li>
                    <li>Starter points: <strong>+10 points</strong></li>
                  </ul>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
