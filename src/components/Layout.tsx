import { Outlet, Link, useNavigate } from 'react-router-dom';
import { LogOut, User, Swords } from 'lucide-react';
import { logOut } from '../firebase';
import { useAuthStore } from '../store/useAuthStore';

export default function Layout() {
  const navigate = useNavigate();
  const { profile } = useAuthStore();

  const handleLogout = async () => {
    await logOut();
    navigate('/login');
  };

  return (
    <div className="min-h-screen font-pixel text-xl selection:bg-[#21262d] selection:text-[#c9d1d9]">
      <nav className="border-b-4 border-[#30363d] bg-[#010409] shadow-[0px_4px_0px_0px_rgba(0,0,0,1)] relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20">
            <div className="flex items-center">
              <Link to="/" className="flex items-center gap-3 text-3xl font-bold text-[#c9d1d9] hover:text-[#2ea043] transition-colors drop-shadow-[3px_3px_0px_rgba(0,0,0,1)]">
                <Swords className="w-8 h-8 text-[#238636]" />
                <span>CF DUEL</span>
              </Link>
            </div>
            
            {profile?.isVerified && (
              <div className="flex items-center gap-4">
                <Link 
                  to="/profile" 
                  className="flex items-center gap-2 px-4 py-2 bg-[#21262d] text-[#c9d1d9] border-4 border-[#010409] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-[2px] hover:translate-x-[2px] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition-all text-xl font-bold uppercase"
                >
                  <User className="w-5 h-5" />
                  <span>{profile.codeforcesHandle}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 px-4 py-2 bg-[#21262d] text-[#c9d1d9] border-4 border-[#010409] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-[2px] hover:translate-x-[2px] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition-all text-xl font-bold uppercase"
                >
                  <LogOut className="w-5 h-5" />
                  <span>EXIT</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Outlet />
      </main>
    </div>
  );
}
