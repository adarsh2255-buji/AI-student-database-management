'use client';

import { useState } from 'react';
import { updatePassword } from '@/app/actions/updatePassword';

export default function UpdatePasswordPage() {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(formData: FormData) {
    setIsPending(true);
    setError(null);

    const result = await updatePassword(formData);

    if (result?.error) {
      setError(result.error);
      setIsPending(false);
    }
    // If successful, the server action will automatically redirect them!
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-xl border border-gray-100">
        
        <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-6">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
        </div>

        <h1 className="text-2xl font-bold text-gray-900 mb-2">Secure Your Account</h1>
        <p className="text-gray-500 mb-6">
          You are currently using a temporary password. Please create a new, private password to access your dashboard.
        </p>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-lg text-sm border border-red-200">
            {error}
          </div>
        )}

        <form action={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">New Password</label>
            <input 
              name="newPassword" 
              type="password" 
              required 
              minLength={6}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-black" 
              placeholder="••••••••" 
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1 text-black">Confirm New Password</label>
            <input 
              name="confirmPassword" 
              type="password" 
              required 
              minLength={6}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-black" 
              placeholder="••••••••" 
            />
          </div>

          <button 
            type="submit" 
            disabled={isPending}
            className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition disabled:bg-blue-300 mt-2"
          >
            {isPending ? 'Updating...' : 'Save Password & Continue'}
          </button>
        </form>
      </div>
    </div>
  );
}