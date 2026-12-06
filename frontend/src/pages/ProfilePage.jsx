import { useState } from 'react';
import { CheckCircle2, KeyRound, ShieldCheck, UserRound } from 'lucide-react';
import { WorkspaceLayout } from '../components/WorkspaceLayout';
import { TiltCard3D } from '../components/TiltCard3D';
import { useAuth } from '../hooks/useAuth';
import { api } from '../utils/api';

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    try {
      await updateProfile(fullName.trim());
      setProfileMsg('Profile updated successfully.');
    } catch (err) {
      setProfileErr(err.message || 'Failed to update profile.');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwMsg('');
    setPwErr('');
    try {
      await api.changePassword({ current_password: currentPassword, new_password: newPassword });
      setPwMsg('Password changed successfully.');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPwErr(err.message || 'Could not update password.');
    }
  };

  return (
    <WorkspaceLayout title="User Profile" eyebrow="ACCOUNT IDENTITY // SECURITY">
      <div className="grid lg:grid-cols-2 gap-6">
        <TiltCard3D maxTilt={3} className="glass-panel cyber-hud-corners rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-3">
            <span className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-400/35 grid place-items-center text-cyan-300 font-display font-bold text-lg">
              {user?.full_name?.charAt(0).toUpperCase()}
            </span>
            <div>
              <h2 className="font-display font-bold text-lg text-white">{user?.full_name}</h2>
              <p className="text-xs font-mono-cyber text-cyan-400 uppercase">
                ROLE: {user?.role} • {user?.email}
              </p>
            </div>
          </div>

          <form onSubmit={handleProfileSave} className="space-y-4 pt-2 border-t border-slate-800">
            <div>
              <label className="block text-xs font-mono-cyber text-slate-400 mb-1.5">
                DISPLAY NAME
              </label>
              <div className="relative">
                <UserRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 pl-10 pr-4 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            {profileMsg && (
              <p className="text-xs text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> {profileMsg}
              </p>
            )}
            {profileErr && <p className="text-xs text-rose-400">{profileErr}</p>}

            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-cyan-400 text-slate-950 font-bold text-sm hover:bg-cyan-300 transition cursor-pointer"
            >
              Save Profile
            </button>
          </form>
        </TiltCard3D>

        <TiltCard3D maxTilt={3} className="glass-panel cyber-hud-corners rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-violet-300">
            <KeyRound className="w-5 h-5" />
            <h2 className="font-display font-bold text-lg text-white">Change Password</h2>
          </div>

          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div>
              <label className="block text-xs font-mono-cyber text-slate-400 mb-1.5">
                CURRENT PASSWORD
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-xs font-mono-cyber text-slate-400 mb-1.5">
                NEW PASSWORD (MIN 8 CHARS)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
              />
            </div>

            {pwMsg && (
              <p className="text-xs text-emerald-400 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> {pwMsg}
              </p>
            )}
            {pwErr && <p className="text-xs text-rose-400">{pwErr}</p>}

            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-violet-500/25 border border-violet-400/50 text-violet-100 font-bold text-sm hover:bg-violet-500/35 transition cursor-pointer"
            >
              Update Password
            </button>
          </form>
        </TiltCard3D>
      </div>
    </WorkspaceLayout>
  );
}
