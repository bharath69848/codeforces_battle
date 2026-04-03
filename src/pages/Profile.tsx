import { useState, useEffect } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuthStore } from '../store/useAuthStore';
import { User, Trophy, XCircle, Swords, ExternalLink, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

export default function Profile() {
  const { user, profile } = useAuthStore();
  const [cfData, setCfData] = useState<any>(null);
  const [matchHistory, setMatchHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfileData = async () => {
      if (!user || !profile?.codeforcesHandle) return;

      try {
        const cfRes = await fetch(`https://codeforces.com/api/user.info?handles=${profile.codeforcesHandle}`);
        const cfJson = await cfRes.json();
        if (cfJson.status === 'OK') {
          setCfData(cfJson.result[0]);
        }

        const matchesRef = collection(db, 'matches');
        const q = query(
          matchesRef,
          where('participants', 'array-contains', user.uid),
          where('status', '==', 'finished')
        );
        
        const querySnapshot = await getDocs(q);
        const matches = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })).sort((a: any, b: any) => b.endTime?.toMillis() - a.endTime?.toMillis());
        
        setMatchHistory(matches);
      } catch (err) {
        console.error("Error fetching profile data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfileData();
  }, [user, profile]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-16 h-16 text-[#c9d1d9] animate-spin" />
      </div>
    );
  }

  const winRate = profile?.stats?.totalMatches 
    ? Math.round((profile.stats.wins / profile.stats.totalMatches) * 100) 
    : 0;

  return (
    <div className="max-w-5xl mx-auto space-y-10 font-pixel">
      <div className="bg-[#161b22] border-4 border-[#010409] shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
        <div className="p-8 bg-[#21262d] border-b-4 border-[#010409] flex flex-col sm:flex-row items-center sm:items-start gap-8">
          <div className="w-32 h-32 bg-[#161b22] border-4 border-[#010409] shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex items-center justify-center shrink-0 overflow-hidden">
            {cfData?.titlePhoto ? (
              <img src={cfData.titlePhoto} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <User className="w-16 h-16 text-[#c9d1d9]" />
            )}
          </div>
          
          <div className="flex-grow text-center sm:text-left">
            <h1 className="text-5xl font-bold text-[#c9d1d9] mb-4 uppercase drop-shadow-[2px_2px_0px_rgba(0,0,0,1)]">{profile?.codeforcesHandle}</h1>
            <div className="flex flex-wrap justify-center sm:justify-start gap-4 text-xl text-[#c9d1d9] font-bold mb-6">
              {cfData && (
                <>
                  <span className="flex items-center gap-2 bg-[#161b22] border-2 border-[#010409] px-3 py-1 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                    <span>RATING:</span> 
                    <span className={cfData.rating >= 2400 ? 'text-red-600' : cfData.rating >= 2100 ? 'text-orange-500' : cfData.rating >= 1900 ? 'text-purple-600' : cfData.rating >= 1600 ? 'text-blue-600' : cfData.rating >= 1400 ? 'text-cyan-600' : cfData.rating >= 1200 ? 'text-green-600' : 'text-[#8b949e]'}>
                      {cfData.rating || 'UNRATED'}
                    </span>
                  </span>
                  <span className="flex items-center gap-2 bg-[#161b22] border-2 border-[#010409] px-3 py-1 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                    <span>MAX:</span> {cfData.maxRating || 'UNRATED'}
                  </span>
                  <span className="flex items-center gap-2 bg-[#161b22] border-2 border-[#010409] px-3 py-1 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                    <span>RANK:</span> {cfData.rank || 'UNRATED'}
                  </span>
                </>
              )}
            </div>
            <a 
              href={`https://codeforces.com/profile/${profile?.codeforcesHandle}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xl font-bold text-[#c9d1d9] bg-[#21262d] border-2 border-[#010409] px-4 py-2 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-[2px] hover:translate-x-[2px] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition-all uppercase"
            >
              VIEW PROFILE <ExternalLink className="w-5 h-5" />
            </a>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 divide-x-0 sm:divide-x-4 divide-y-4 sm:divide-y-0 divide-black bg-[#161b22]">
          <div className="p-6 text-center">
            <div className="text-5xl font-bold text-[#c9d1d9] drop-shadow-[2px_2px_0px_rgba(48,54,61,1)]">{profile?.stats?.totalMatches || 0}</div>
            <div className="text-xl text-[#8b949e] font-bold uppercase mt-2">MATCHES</div>
          </div>
          <div className="p-6 text-center">
            <div className="text-5xl font-bold text-[#238636] drop-shadow-[2px_2px_0px_rgba(0,0,0,0.2)]">{profile?.stats?.wins || 0}</div>
            <div className="text-xl text-[#8b949e] font-bold uppercase mt-2">WINS</div>
          </div>
          <div className="p-6 text-center">
            <div className="text-5xl font-bold text-[#f85149] drop-shadow-[2px_2px_0px_rgba(0,0,0,0.2)]">{profile?.stats?.losses || 0}</div>
            <div className="text-xl text-[#8b949e] font-bold uppercase mt-2">LOSSES</div>
          </div>
          <div className="p-6 text-center">
            <div className="text-5xl font-bold text-[#2ea043] drop-shadow-[2px_2px_0px_rgba(0,0,0,1)]">{winRate}%</div>
            <div className="text-xl text-[#8b949e] font-bold uppercase mt-2">WIN RATE</div>
          </div>
        </div>
      </div>

      <div className="bg-[#161b22] border-4 border-[#010409] shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
        <div className="px-8 py-6 border-b-4 border-[#010409] bg-[#21262d]">
          <h2 className="text-3xl font-bold text-[#c9d1d9] flex items-center gap-3 uppercase">
            <Swords className="w-8 h-8" />
            MATCH HISTORY
          </h2>
        </div>
        
        {matchHistory.length === 0 ? (
          <div className="p-12 text-center text-2xl font-bold text-[#8b949e] uppercase">
            NO BATTLES FOUGHT YET.
          </div>
        ) : (
          <ul className="divide-y-4 divide-black">
            {matchHistory.map((match) => {
              const isWinner = match.winnerId === user?.uid;
              return (
                <li key={match.id} className="p-6 hover:bg-[#0d1117] transition-colors">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-6">
                      <div className={`p-4 border-4 border-[#010409] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] ${isWinner ? 'bg-[#21262d] text-[#c9d1d9]' : 'bg-[#da3633] text-[#ffffff]'}`}>
                        {isWinner ? <Trophy className="w-8 h-8" /> : <XCircle className="w-8 h-8" />}
                      </div>
                      <div>
                        <div className="font-bold text-[#c9d1d9] text-2xl flex flex-wrap items-center gap-3 uppercase">
                          {match.problem?.name || 'UNKNOWN LEVEL'}
                          <span className="text-lg px-3 py-1 bg-[#010409] text-[#ffffff] border-2 border-[#010409]">
                            LVL {match.difficulty}
                          </span>
                        </div>
                        <div className="text-xl text-[#8b949e] font-bold mt-2 uppercase">
                          {match.endTime ? format(match.endTime.toDate(), 'MMM d, yyyy • h:mm a') : 'UNKNOWN DATE'}
                        </div>
                      </div>
                    </div>
                    <div className="sm:text-right w-full sm:w-auto">
                      <div className={`text-3xl font-bold uppercase drop-shadow-[2px_2px_0px_rgba(0,0,0,0.2)] ${isWinner ? 'text-[#238636]' : 'text-[#f85149]'}`}>
                        {isWinner ? 'VICTORY' : 'DEFEAT'}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
