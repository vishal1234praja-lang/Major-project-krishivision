import { useState, type FormEvent } from 'react';
import { CheckCircle2, LogOut } from 'lucide-react';
import { authFetch } from '../lib/firebase';
import type { AppUser } from '../types/krishi';

interface ProfileViewProps {
  user: AppUser;
  onUserUpdated: (updated: AppUser) => void;
  onSignOut: () => Promise<void>;
}

export function ProfileView({
  user,
  onUserUpdated,
  onSignOut,
}: ProfileViewProps) {
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone || '');
  const [location, setLocation] = useState(user.location || '');
  const [farmSizeAcres, setFarmSizeAcres] = useState(
    String(user.farmSizeAcres ?? ''),
  );
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedOk(false);
    setError(null);
    try {
      const res = await authFetch('/api/me', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          phone,
          location,
          farmSizeAcres: farmSizeAcres ? Number(farmSizeAcres) : 0,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not save profile.');
      onUserUpdated(json.user);
      setSavedOk(true);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to update profile.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#14221B] tracking-tight">
          Farmer Profile & Account
        </h1>
        <p className="text-sm text-[#4F6358] mt-1">
          Manage your contact details, default weather district, and farm
          acreage.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#DCE4DD] rounded-xl p-6 space-y-5"
      >
        <div className="pb-4 border-b border-[#EEF3EE] flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-[#14221B]">{user.email}</p>
            <p className="text-xs text-[#4F6358] mt-0.5 capitalize">
              Account Role: {user.role} · Member since{' '}
              {new Date(user.createdAt).toLocaleDateString()}
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#B91C1C] border border-[#FCA5A5] rounded-lg hover:bg-[#FEF2F2] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#4F6358] mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg focus:outline-none focus:border-[#165B3A]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6358] mb-1">
              Phone Number
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98XXXXXXXX"
              className="w-full px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg focus:outline-none focus:border-[#165B3A]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6358] mb-1">
              Default Farm District / City
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Nashik, Maharashtra"
              className="w-full px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg focus:outline-none focus:border-[#165B3A]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6358] mb-1">
              Total Farm Size (Acres)
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={farmSizeAcres}
              onChange={(e) => setFarmSizeAcres(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F7F9F7] border border-[#DCE4DD] rounded-lg focus:outline-none focus:border-[#165B3A]"
            />
          </div>
        </div>

        {error && <p className="text-sm text-[#B91C1C]">{error}</p>}
        {savedOk && (
          <p className="text-sm text-[#15803D] inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            Profile updated in PostgreSQL.
          </p>
        )}

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#165B3A] rounded-lg hover:bg-[#11482E] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving Changes...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
