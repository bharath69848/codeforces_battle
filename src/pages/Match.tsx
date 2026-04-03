import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, onSnapshot, updateDoc, getDoc, serverTimestamp, runTransaction } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuthStore } from '../store/useAuthStore';
import { Trophy, Clock, Copy, CheckCircle, AlertCircle, ExternalLink, Loader2, Swords } from 'lucide-react';

export default function Match() {
  const { matchId } = useParams<{ matchId: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuthStore();
  
  const [match, setMatch] = useState<any>(null);
  const [opponentProfile, setOpponentProfile] = useState<any>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!matchId) return;

    const unsubscribe = onSnapshot(doc(db, 'matches', matchId), async (docSnap) => {
      if (docSnap.exists()) {
        const matchData = docSnap.data();
        setMatch(matchData);

        if (matchData.participants.length === 2 && user) {
          const opponentId = matchData.participants.find((id: string) => id !== user.uid);
          if (opponentId) {
            const oppSnap = await getDoc(doc(db, 'users', opponentId));
            if (oppSnap.exists()) {
              setOpponentProfile(oppSnap.data());
            }
          }
        }
      } else {
        setError('Match not found');
      }
    }, (err) => {
      console.error("Error listening to match:", err);
      setError('Failed to load match data');
    });

    return () => unsubscribe();
  }, [matchId, user]);

  useEffect(() => {
    const initializeMatch = async () => {
      if (!match || !user || match.status !== 'active' || match.problem) return;
      if (match.participants[0] !== user.uid) return;

      try {
        const response = await fetch('https://codeforces.com/api/problemset.problems');
        const data = await response.json();
        
        if (data.status !== 'OK') throw new Error('Failed to fetch problems');

        const suitableProblems = data.result.problems.filter(
          (p: any) => p.rating === match.difficulty
        );

        if (suitableProblems.length === 0) throw new Error('No problems found for this difficulty');

        const randomProblem = suitableProblems[Math.floor(Math.random() * suitableProblems.length)];

        await updateDoc(doc(db, 'matches', matchId!), {
          problem: {
            name: randomProblem.name,
            contestId: randomProblem.contestId,
            index: randomProblem.index,
            rating: randomProblem.rating
          },
          startTime: serverTimestamp()
        });
      } catch (err) {
        console.error("Error initializing match:", err);
        setError('Failed to assign problem. Please try creating a new match.');
      }
    };

    initializeMatch();
  }, [match, user, matchId]);

  useEffect(() => {
    if (!match || match.status !== 'active' || !match.problem || !profile || !opponentProfile) return;

    const checkSubmissions = async () => {
      try {
        const [myRes, oppRes] = await Promise.all([
          fetch(`https://codeforces.com/api/user.status?handle=${profile.codeforcesHandle}`),
          fetch(`https://codeforces.com/api/user.status?handle=${opponentProfile.codeforcesHandle}`)
        ]);

        const myData = await myRes.json();
        const oppData = await oppRes.json();

        if (myData.status !== 'OK' || oppData.status !== 'OK') return;

        const isMatchProblem = (sub: any) => 
          sub.problem.contestId === match.problem.contestId && 
          sub.problem.index === match.problem.index &&
          sub.verdict === 'OK';

        const myWin = myData.result.find(isMatchProblem);
        const oppWin = oppData.result.find(isMatchProblem);

        if (myWin || oppWin) {
          let winnerId = null;
          
          if (myWin && oppWin) {
            winnerId = myWin.creationTimeSeconds < oppWin.creationTimeSeconds ? user!.uid : opponentProfile.uid;
          } else if (myWin) {
            winnerId = user!.uid;
          } else {
            winnerId = opponentProfile.uid;
          }

          await runTransaction(db, async (transaction) => {
            const matchRef = doc(db, 'matches', matchId!);
            const myRef = doc(db, 'users', user!.uid);
            const oppRef = doc(db, 'users', opponentProfile.uid);

            // Execute all reads first
            const [matchDoc, myDoc, oppDoc] = await Promise.all([
              transaction.get(matchRef),
              transaction.get(myRef),
              transaction.get(oppRef)
            ]);
            
            if (matchDoc.data()?.status === 'finished') return;

            // Execute all writes
            transaction.update(matchRef, {
              status: 'finished',
              winnerId,
              endTime: serverTimestamp()
            });

            const myStats = myDoc.data()?.stats || { wins: 0, losses: 0, totalMatches: 0 };
            transaction.update(myRef, {
              'stats.totalMatches': myStats.totalMatches + 1,
              'stats.wins': winnerId === user!.uid ? myStats.wins + 1 : myStats.wins,
              'stats.losses': winnerId !== user!.uid ? myStats.losses + 1 : myStats.losses
            });

            const oppStats = oppDoc.data()?.stats || { wins: 0, losses: 0, totalMatches: 0 };
            transaction.update(oppRef, {
              'stats.totalMatches': oppStats.totalMatches + 1,
              'stats.wins': winnerId === opponentProfile.uid ? oppStats.wins + 1 : oppStats.wins,
              'stats.losses': winnerId !== opponentProfile.uid ? oppStats.losses + 1 : oppStats.losses
            });
          });
        }
      } catch (err: any) {
        if (err.message === 'Failed to fetch') {
          // Ignore transient network errors during polling
          return;
        }
        console.error("Error checking submissions:", err);
      }
    };

    pollingIntervalRef.current = setInterval(checkSubmissions, 10000);

    return () => {
      if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current);
    };
  }, [match, profile, opponentProfile, user, matchId]);

  const copyRoomId = () => {
    navigator.clipboard.writeText(matchId || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 font-pixel">
        <AlertCircle className="w-16 h-16 text-[#f85149] mb-6 drop-shadow-[2px_2px_0px_rgba(0,0,0,1)]" />
        <h2 className="text-4xl font-bold text-[#ffffff] mb-8 drop-shadow-[2px_2px_0px_rgba(0,0,0,1)] uppercase">{error}</h2>
        <button
          onClick={() => navigate('/')}
          className="px-6 py-3 bg-[#21262d] border-4 border-[#010409] shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] text-[#c9d1d9] text-2xl font-bold uppercase transition-all hover:bg-[#30363d] hover:translate-y-[2px] hover:translate-x-[2px] hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
        >
          BACK TO MENU
        </button>
      </div>
    );
  }

  if (!match) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-16 h-16 text-[#c9d1d9] animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto font-pixel">
      {/* Header */}
      <div className="bg-[#238636] border-4 border-[#010409] shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] p-6 mb-10">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-center md:text-left">
            <h1 className="text-4xl font-bold text-[#ffffff] drop-shadow-[3px_3px_0px_rgba(0,0,0,1)] flex items-center justify-center md:justify-start gap-3 uppercase">
              <Swords className="w-10 h-10 text-[#2ea043]" />
              Battle Arena
            </h1>
            <p className="text-[#8b949e] text-2xl mt-2 font-bold">LEVEL: {match.difficulty}</p>
          </div>
          <div className="flex items-center gap-3 bg-[#161b22] border-4 border-[#010409] p-3 shadow-[inset_4px_4px_0px_0px_rgba(0,0,0,0.1)]">
            <span className="text-xl font-bold text-[#c9d1d9]">ROOM CODE:</span>
            <code className="text-2xl text-[#238636] font-bold bg-[#0d1117] px-2 border-2 border-[#010409]">{matchId}</code>
            <button
              onClick={copyRoomId}
              className="ml-2 bg-[#21262d] border-2 border-[#010409] p-2 hover:bg-[#30363d] transition-colors shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:translate-y-[2px] active:translate-x-[2px] active:shadow-none"
              title="Copy Room ID"
            >
              {copied ? <CheckCircle className="w-6 h-6 text-[#c9d1d9]" /> : <Copy className="w-6 h-6 text-[#c9d1d9]" />}
            </button>
          </div>
        </div>
      </div>

      {/* Waiting State */}
      {match.status === 'waiting' && (
        <div className="text-center py-24 bg-[#161b22] border-4 border-[#010409] shadow-[12px_12px_0px_0px_rgba(0,0,0,1)]">
          <Loader2 className="w-20 h-20 text-[#238636] animate-spin mx-auto mb-6" />
          <h2 className="text-5xl font-bold text-[#c9d1d9] mb-4 uppercase">Waiting for Challenger...</h2>
          <p className="text-2xl text-[#8b949e] font-bold">SHARE THE ROOM CODE TO BEGIN THE DUEL.</p>
        </div>
      )}

      {/* Active or Finished State */}
      {(match.status === 'active' || match.status === 'finished') && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Participants */}
          <div className="lg:col-span-1 flex flex-col gap-6">
            <div className={`p-6 border-4 border-[#010409] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] ${match.winnerId === user?.uid ? 'bg-[#21262d]' : 'bg-[#161b22]'}`}>
              <div className="flex flex-col items-center text-center gap-2">
                <span className="text-3xl font-bold text-[#c9d1d9] uppercase">{profile?.codeforcesHandle}</span>
                <span className="text-xl font-bold text-[#8b949e] bg-[#21262d] px-2 border-2 border-[#010409]">PLAYER 1</span>
                {match.winnerId === user?.uid && <Trophy className="w-12 h-12 text-[#238636] mt-2 animate-bounce" />}
              </div>
            </div>
            
            <div className="flex justify-center my-2">
              <div className="px-6 py-3 bg-[#21262d] border-4 border-[#010409] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] text-3xl font-bold text-[#c9d1d9] rotate-[-5deg] uppercase">
                VS
              </div>
            </div>

            <div className={`p-6 border-4 border-[#010409] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] ${match.winnerId === opponentProfile?.uid ? 'bg-[#21262d]' : 'bg-[#161b22]'}`}>
              <div className="flex flex-col items-center text-center gap-2">
                <span className="text-3xl font-bold text-[#c9d1d9] uppercase">{opponentProfile?.codeforcesHandle || '???'}</span>
                <span className="text-xl font-bold text-[#8b949e] bg-[#21262d] px-2 border-2 border-[#010409]">PLAYER 2</span>
                {match.winnerId === opponentProfile?.uid && <Trophy className="w-12 h-12 text-[#238636] mt-2 animate-bounce" />}
              </div>
            </div>
          </div>

          {/* Problem Area */}
          <div className="lg:col-span-2">
            <div className="bg-[#161b22] border-4 border-[#010409] shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] p-8 h-full flex flex-col">
              {match.status === 'active' && !match.problem ? (
                <div className="flex flex-col items-center justify-center h-full py-20">
                  <Loader2 className="w-16 h-16 text-[#c9d1d9] animate-spin mb-6" />
                  <p className="text-3xl font-bold text-[#c9d1d9] uppercase">GENERATING LEVEL...</p>
                </div>
              ) : match.problem ? (
                <div className="flex flex-col h-full">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8 pb-6 border-b-4 border-[#010409]">
                    <div>
                      <h2 className="text-4xl font-bold text-[#238636] mb-2 uppercase drop-shadow-[2px_2px_0px_rgba(0,0,0,1)]">{match.problem.name}</h2>
                      <p className="text-2xl font-bold text-[#c9d1d9] bg-[#21262d] inline-block px-2 border-2 border-[#010409]">
                        CF {match.problem.contestId}{match.problem.index} • RATING: {match.problem.rating}
                      </p>
                    </div>
                    {match.status === 'active' && (
                      <div className="flex items-center gap-2 text-[#ffffff] bg-[#010409] px-4 py-2 border-4 border-[#238636] animate-pulse">
                        <Clock className="w-6 h-6 text-[#238636]" />
                        <span className="text-2xl font-bold uppercase">FIGHT!</span>
                      </div>
                    )}
                  </div>

                  <div className="flex-grow flex flex-col items-center justify-center py-10">
                    {match.status === 'finished' ? (
                      <div className="text-center">
                        <Trophy className="w-32 h-32 text-[#2ea043] mx-auto mb-6 drop-shadow-[4px_4px_0px_rgba(0,0,0,1)]" />
                        <h3 className="text-6xl font-bold text-[#c9d1d9] mb-4 uppercase drop-shadow-[2px_2px_0px_rgba(0,0,0,0.2)]">
                          {match.winnerId === user?.uid ? 'YOU WIN!' : 'GAME OVER'}
                        </h3>
                        <p className="text-2xl font-bold text-[#8b949e] mb-10 uppercase">
                          {match.winnerId === user?.uid 
                            ? 'FLAWLESS VICTORY.' 
                            : `${opponentProfile?.codeforcesHandle} DEFEATED YOU.`}
                        </p>
                        <button
                          onClick={() => navigate('/')}
                          className="px-8 py-4 bg-[#21262d] border-4 border-[#010409] shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:bg-[#30363d] hover:translate-y-[2px] hover:translate-x-[2px] hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] text-[#c9d1d9] text-2xl font-bold uppercase transition-all"
                        >
                          CONTINUE?
                        </button>
                      </div>
                    ) : (
                      <div className="text-center">
                        <a
                          href={`https://codeforces.com/problemset/problem/${match.problem.contestId}/${match.problem.index}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-3 px-8 py-4 bg-[#21262d] border-4 border-[#010409] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:bg-[#30363d] hover:translate-y-[2px] hover:translate-x-[2px] hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] text-[#c9d1d9] text-3xl font-bold uppercase transition-all"
                        >
                          OPEN PROBLEM
                          <ExternalLink className="w-8 h-8" />
                        </a>
                        <div className="mt-10 bg-[#010409] text-[#ffffff] border-4 border-[#30363d] p-6 shadow-[8px_8px_0px_0px_rgba(48,54,61,1)]">
                          <p className="text-2xl font-bold uppercase leading-relaxed">
                            SOLVE ON CODEFORCES.<br/>
                            WE ARE SCANNING SUBMISSIONS.<br/>
                            FIRST <span className="text-[#238636]">ACCEPTED</span> WINS!
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
