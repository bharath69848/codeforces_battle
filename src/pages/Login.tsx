import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Swords, Github } from 'lucide-react';
import { signInWithGoogle } from '../firebase';

export default function Login() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleGoogleLogin = async () => {
    try {
      setIsLoading(true);
      setError('');
      await signInWithGoogle();
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Failed to sign in');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-pixel">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="flex justify-center mb-4">
          <div className="p-4 bg-[#21262d] border-4 border-[#010409] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] rotate-[-5deg]">
            <Swords className="w-20 h-20 text-[#c9d1d9]" />
          </div>
        </div>
        <h2 className="mt-6 text-center text-6xl font-extrabold text-[#c9d1d9] drop-shadow-[4px_4px_0px_rgba(0,0,0,1)] tracking-widest">
          CF DUEL
        </h2>
        <p className="mt-4 text-center text-2xl text-[#2ea043] drop-shadow-[2px_2px_0px_rgba(0,0,0,1)]">
          INSERT COIN TO PLAY
        </p>
      </div>

      <div className="mt-12 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-[#161b22] py-8 px-4 border-4 border-[#010409] shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] sm:px-10">
          {error && (
            <div className="mb-6 bg-[#da3633] border-4 border-[#010409] text-[#ffffff] px-4 py-3 text-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]" role="alert">
              <span className="block sm:inline">{error}</span>
            </div>
          )}

          <div>
            <button
              onClick={handleGoogleLogin}
              disabled={isLoading}
              className="w-full flex justify-center items-center py-4 px-4 border-4 border-[#010409] shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] text-2xl font-bold text-[#c9d1d9] bg-[#21262d] hover:bg-[#30363d] hover:translate-y-[2px] hover:translate-x-[2px] hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all uppercase disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Github className="w-8 h-8 mr-3" />
              {isLoading ? 'LOADING...' : 'START GAME (GOOGLE)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
