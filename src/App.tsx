import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from './firebase';
import { useAuthStore } from './store/useAuthStore';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';

import Layout from './components/Layout';
import Login from './pages/Login';
import Verify from './pages/Verify';
import Dashboard from './pages/Dashboard';
import Match from './pages/Match';
import Profile from './pages/Profile';

export default function App() {
  const { setUser, setProfile, setLoading, loading, user, profile } = useAuthStore();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const userRef = doc(db, 'users', currentUser.uid);
        const userSnap = await getDoc(userRef);
        
        if (userSnap.exists()) {
          setProfile(userSnap.data() as any);
          await updateDoc(userRef, { lastSeen: serverTimestamp() });
        } else {
          // Create new user profile
          const newProfile = {
            uid: currentUser.uid,
            email: currentUser.email || '',
            displayName: currentUser.displayName || '',
            isVerified: false,
            stats: {
              wins: 0,
              losses: 0,
              totalMatches: 0
            },
            createdAt: serverTimestamp(),
            lastSeen: serverTimestamp()
          };
          await setDoc(userRef, newProfile);
          setProfile(newProfile as any);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [setUser, setProfile, setLoading]);

  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => {
      const userRef = doc(db, 'users', user.uid);
      updateDoc(userRef, { lastSeen: serverTimestamp() }).catch(console.error);
    }, 60000); // Update every minute
    return () => clearInterval(interval);
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0d1117] text-[#ffffff] flex flex-col items-center justify-center font-pixel">
        <div className="text-6xl text-[#2ea043] drop-shadow-[4px_4px_0px_rgba(0,0,0,1)] animate-bounce mb-4">LOADING...</div>
        <div className="w-64 h-8 border-4 border-[#30363d] p-1">
          <div className="w-full h-full bg-[#238636] animate-pulse"></div>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
        
        <Route path="/" element={user ? <Layout /> : <Navigate to="/login" />}>
          <Route index element={
            !profile?.isVerified ? <Navigate to="/verify" /> : <Dashboard />
          } />
          <Route path="verify" element={
            profile?.isVerified ? <Navigate to="/" /> : <Verify />
          } />
          <Route path="match/:matchId" element={
            !profile?.isVerified ? <Navigate to="/verify" /> : <Match />
          } />
          <Route path="profile" element={
            !profile?.isVerified ? <Navigate to="/verify" /> : <Profile />
          } />
        </Route>
      </Routes>
    </Router>
  );
}
