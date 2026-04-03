import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuthStore } from '../store/useAuthStore';
import { CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

export default function Verify() {
  const navigate = useNavigate();
  const { user, profile, setProfile } = useAuthStore();
  const [handle, setHandle] = useState('');
  const [status, setStatus] = useState<'idle' | 'checking' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const checkVerification = async () => {
    if (!handle.trim()) {
      setErrorMessage('Please enter a valid handle');
      setStatus('error');
      return;
    }

    setStatus('checking');
    setErrorMessage('');

    try {
      // Fetch recent submissions for the handle
      const response = await fetch(`https://codeforces.com/api/user.status?handle=${handle}`);
      const data = await response.json();

      if (data.status !== 'OK') {
        throw new Error(data.comment || 'Failed to fetch submissions from Codeforces');
      }

      // Check for a recent compilation error
      const hasCompilationError = data.result.some((sub: any) => sub.verdict === 'COMPILATION_ERROR');

      if (hasCompilationError) {
        // Update user profile
        if (user) {
          const userRef = doc(db, 'users', user.uid);
          await updateDoc(userRef, {
            codeforcesHandle: handle,
            isVerified: true
          });
          
          setProfile({
            ...profile!,
            codeforcesHandle: handle,
            isVerified: true
          });
          
          setStatus('success');
          setTimeout(() => {
            navigate('/');
          }, 1500);
        }
      } else {
        setStatus('error');
        setErrorMessage('No recent compilation error found. Please submit a compilation error and try again.');
      }
    } catch (err: any) {
      setStatus('error');
      setErrorMessage(err.message || 'An error occurred during verification');
    }
  };

  return (
    <div className="max-w-xl mx-auto mt-10 font-pixel">
      <div className="bg-[#161b22] border-4 border-[#010409] shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
        <div className="px-8 py-8">
          <h2 className="text-5xl font-bold text-[#ffffff] mb-4 drop-shadow-[4px_4px_0px_rgba(0,0,0,1)]">PLAYER SETUP</h2>
          <p className="text-[#8b949e] mb-8 text-2xl drop-shadow-[2px_2px_0px_rgba(0,0,0,1)]">
            LINK YOUR CODEFORCES ACCOUNT TO ENTER THE ARENA.
          </p>

          <div className="space-y-8">
            <div>
              <label htmlFor="handle" className="block text-2xl font-bold text-[#ffffff] mb-3 drop-shadow-[2px_2px_0px_rgba(0,0,0,1)]">
                CF HANDLE:
              </label>
              <input
                type="text"
                id="handle"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                className="w-full px-4 py-3 bg-[#161b22] border-4 border-[#010409] text-[#c9d1d9] text-2xl focus:outline-none focus:bg-[#010409] placeholder-gray-400 shadow-[inset_4px_4px_0px_0px_rgba(0,0,0,0.1)]"
                placeholder="e.g. tourist"
                disabled={status === 'checking' || status === 'success'}
              />
            </div>

            <div className="bg-[#21262d] border-4 border-[#010409] shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] p-6">
              <h3 className="text-2xl font-bold text-[#c9d1d9] mb-3 uppercase">Mission Briefing:</h3>
              <ol className="list-decimal list-inside text-xl text-[#c9d1d9] space-y-3 font-bold">
                <li>ENTER HANDLE ABOVE.</li>
                <li>SUBMIT A <span className="text-[#f85149] bg-[#161b22] px-2 border-2 border-[#010409]">COMPILATION_ERROR</span> TO ANY PROBLEM.</li>
                <li>CLICK VERIFY TO COMPLETE SETUP.</li>
              </ol>
            </div>

            {status === 'error' && (
              <div className="flex items-start gap-3 text-[#ffffff] text-xl bg-[#010409] border-4 border-[#30363d] p-4 shadow-[4px_4px_0px_0px_rgba(218,54,51,1)]">
                <AlertCircle className="w-8 h-8 shrink-0 text-[#f85149]" />
                <p>{errorMessage}</p>
              </div>
            )}

            {status === 'success' && (
              <div className="flex items-center gap-3 text-[#c9d1d9] text-2xl bg-[#21262d] border-4 border-[#010409] p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] font-bold">
                <CheckCircle className="w-8 h-8" />
                <p>LINK ESTABLISHED! WARPING...</p>
              </div>
            )}

            <button
              onClick={checkVerification}
              disabled={status === 'checking' || status === 'success' || !handle.trim()}
              className="w-full flex justify-center items-center py-4 px-4 border-4 border-[#010409] shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] text-3xl font-bold text-[#c9d1d9] bg-[#21262d] hover:bg-[#30363d] hover:translate-y-[2px] hover:translate-x-[2px] hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all uppercase disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {status === 'checking' ? (
                <>
                  <Loader2 className="w-8 h-8 mr-3 animate-spin" />
                  SCANNING...
                </>
              ) : (
                'VERIFY PLAYER'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
