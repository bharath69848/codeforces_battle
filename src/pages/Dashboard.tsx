import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, addDoc, serverTimestamp, doc, getDoc, updateDoc, onSnapshot, query, where, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuthStore } from '../store/useAuthStore';
import { Users, Plus, LogIn, Loader2 } from 'lucide-react';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, profile } = useAuthStore();
  
  const [difficulty, setDifficulty] = useState('800');
  const [roomIdToJoin, setRoomIdToJoin] = useState('');
  
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState('');
  const [activeUsersCount, setActiveUsersCount] = useState(1);

  useEffect(() => {
    // Query users active in the last 5 minutes
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const q = query(
      collection(db, 'users'),
      where('lastSeen', '>=', Timestamp.fromDate(fiveMinutesAgo))
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      // Ensure at least 1 (the current user)
      setActiveUsersCount(Math.max(1, snapshot.size));
    }, (err) => {
      console.error("Error fetching active users:", err);
    });

    return () => unsubscribe();
  }, []);

  const handleCreateDuel = async () => {
    if (!user) return;
    setIsCreating(true);
    setError('');

    try {
      const matchRef = await addDoc(collection(db, 'matches'), {
        status: 'waiting',
        difficulty: parseInt(difficulty),
        participants: [user.uid],
        createdAt: serverTimestamp()
      });

      navigate(`/match/${matchRef.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to create duel');
      setIsCreating(false);
    }
  };

  const handleJoinDuel = async () => {
    if (!user || !roomIdToJoin.trim()) return;
    setIsJoining(true);
    setError('');

    try {
      const matchRef = doc(db, 'matches', roomIdToJoin.trim());
      const matchSnap = await getDoc(matchRef);

      if (!matchSnap.exists()) {
        throw new Error('Room not found');
      }

      const matchData = matchSnap.data();

      if (matchData.status !== 'waiting') {
        throw new Error('Match is already active or finished');
      }

      if (matchData.participants.length >= 2) {
        throw new Error('Room is full');
      }

      if (matchData.participants.includes(user.uid)) {
        navigate(`/match/${roomIdToJoin.trim()}`);
        return;
      }

      await updateDoc(matchRef, {
        participants: [...matchData.participants, user.uid],
        status: 'active'
      });

      navigate(`/match/${roomIdToJoin.trim()}`);
    } catch (err: any) {
      setError(err.message || 'Failed to join duel');
      setIsJoining(false);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-10 font-pixel">
      <div className="md:col-span-2 space-y-10">
        {error && (
          <div className="bg-[#da3633] border-4 border-[#010409] shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] text-[#ffffff] px-6 py-4 text-2xl font-bold">
            {error}
          </div>
        )}

        <div className="bg-[#161b22] border-4 border-[#010409] shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] p-8">
          <div className="flex items-center gap-4 mb-8">
            <div className="p-3 bg-[#21262d] border-4 border-[#010409] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
              <Plus className="w-8 h-8 text-[#c9d1d9]" />
            </div>
            <h2 className="text-4xl font-bold text-[#c9d1d9] uppercase">Host Game</h2>
          </div>
          
          <div className="space-y-6">
            <div>
              <label className="block text-2xl font-bold text-[#c9d1d9] mb-3">
                SELECT DIFFICULTY LEVEL
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full px-4 py-3 bg-[#010409] border-4 border-[#010409] text-[#c9d1d9] text-2xl font-bold focus:outline-none focus:bg-[#0d1117] shadow-[inset_4px_4px_0px_0px_rgba(0,0,0,0.1)]"
              >
                {Array.from({ length: 18 }, (_, i) => 800 + i * 100).map(diff => (
                  <option key={diff} value={diff}>LEVEL {diff}</option>
                ))}
              </select>
            </div>
            
            <button
              onClick={handleCreateDuel}
              disabled={isCreating}
              className="w-full flex justify-center items-center py-4 px-4 border-4 border-[#010409] shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] text-2xl font-bold text-[#ffffff] bg-[#238636] hover:bg-[#2ea043] hover:translate-y-[2px] hover:translate-x-[2px] hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all uppercase disabled:opacity-50"
            >
              {isCreating ? <Loader2 className="w-8 h-8 animate-spin" /> : 'CREATE ARENA'}
            </button>
          </div>
        </div>

        <div className="bg-[#161b22] border-4 border-[#010409] shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] p-8">
          <div className="flex items-center gap-4 mb-8">
            <div className="p-3 bg-[#21262d] border-4 border-[#010409] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
              <LogIn className="w-8 h-8 text-[#c9d1d9]" />
            </div>
            <h2 className="text-4xl font-bold text-[#c9d1d9] uppercase">Join Game</h2>
          </div>
          
          <div className="space-y-6">
            <div>
              <label className="block text-2xl font-bold text-[#c9d1d9] mb-3">
                ENTER ROOM CODE
              </label>
              <input
                type="text"
                value={roomIdToJoin}
                onChange={(e) => setRoomIdToJoin(e.target.value)}
                placeholder="ROOM ID..."
                className="w-full px-4 py-3 bg-[#010409] border-4 border-[#010409] text-[#c9d1d9] text-2xl font-bold focus:outline-none focus:bg-[#0d1117] shadow-[inset_4px_4px_0px_0px_rgba(0,0,0,0.1)]"
              />
            </div>
            
            <button
              onClick={handleJoinDuel}
              disabled={isJoining || !roomIdToJoin.trim()}
              className="w-full flex justify-center items-center py-4 px-4 border-4 border-[#010409] shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] text-2xl font-bold text-[#c9d1d9] bg-[#21262d] hover:bg-[#30363d] hover:translate-y-[2px] hover:translate-x-[2px] hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all uppercase disabled:opacity-50"
            >
              {isJoining ? <Loader2 className="w-8 h-8 animate-spin" /> : 'JOIN ARENA'}
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-10">
        <div className="bg-[#21262d] border-4 border-[#010409] shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] p-8 text-[#c9d1d9]">
          <div className="flex items-center gap-3 mb-4">
            <Users className="w-8 h-8" />
            <h3 className="text-3xl font-bold uppercase">Players Online</h3>
          </div>
          <div className="text-7xl font-bold text-[#ffffff] drop-shadow-[4px_4px_0px_rgba(0,0,0,1)]">
            {activeUsersCount}
          </div>
        </div>

        <div className="bg-[#21262d] border-4 border-[#010409] shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] p-8 text-[#c9d1d9]">
          <h3 className="text-3xl font-bold uppercase mb-6 border-b-4 border-[#010409] pb-2">Player Stats</h3>
          <div className="space-y-4 text-xl font-bold">
            <div className="flex justify-between items-center bg-[#161b22] border-2 border-[#010409] p-2">
              <span>HANDLE</span>
              <span className="text-[#238636]">{profile?.codeforcesHandle}</span>
            </div>
            <div className="flex justify-between items-center bg-[#161b22] border-2 border-[#010409] p-2">
              <span>MATCHES</span>
              <span>{profile?.stats?.totalMatches || 0}</span>
            </div>
            <div className="flex justify-between items-center bg-[#161b22] border-2 border-[#010409] p-2">
              <span>WINS</span>
              <span className="text-[#238636]">{profile?.stats?.wins || 0}</span>
            </div>
            <div className="flex justify-between items-center bg-[#161b22] border-2 border-[#010409] p-2">
              <span>WIN RATE</span>
              <span className="text-[#c9d1d9] drop-shadow-[1px_1px_0px_rgba(0,0,0,1)]">
                {profile?.stats?.totalMatches ? 
                  Math.round((profile.stats.wins / profile.stats.totalMatches) * 100) : 0}%
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
