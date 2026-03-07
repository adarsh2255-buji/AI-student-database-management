'use client';

import { useState } from 'react';
import { registerTuitionCenter } from '@/app/actions/registerOwner'; // Adjust path if needed
import { useRouter } from 'next/navigation'; // We will need this later to redirect to the dashboard

export default function RegisterOwnerPage() {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const router = useRouter();

  async function handleSubmit(formData: FormData) {
    setIsPending(true);
    setError(null);
    setSuccess(null);

    // Call your secure Server Action
    const result = await registerTuitionCenter(formData);

    if (result.error) {
      setError(result.error);
    } else if (result.success) {
      setSuccess(result.message!);
      router.push('/dashboard'); // We will activate this soon!
    }
    
    setIsPending(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full p-6 bg-white rounded-xl shadow-lg border border-gray-100">
        <h1 className="text-2xl font-bold text-center text-gray-800 mb-6">Register Your Tuition Center</h1>
        
        <form action={handleSubmit} className="space-y-4">
          {/* Status Messages */}
          {error && <div className="p-3 bg-red-50 text-red-600 rounded-md text-sm border border-red-200">{error}</div>}
          {success && <div className="p-3 bg-green-50 text-green-600 rounded-md text-sm border border-green-200">{success}</div>}

          {/* Center Name Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tuition Center Name</label>
            <input 
              type="text" 
              name="institutionName" 
              required 
              className="w-full rounded-lg border border-gray-300 p-2.5 text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition" 
              placeholder="e.g., Brilliant Study Centre" 
            />
          </div>

          {/* Owner Name Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Your Full Name</label>
            <input 
              type="text" 
              name="ownerName" 
              required 
              className="w-full rounded-lg border border-gray-300 p-2.5 text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition" 
              placeholder="e.g., Rahul K" 
            />
          </div>

          {/* Email Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
            <input 
              type="email" 
              name="email" 
              required 
              className="w-full rounded-lg border border-gray-300 p-2.5 text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition" 
              placeholder="admin@center.com" 
            />
          </div>

          {/* Password Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input 
              type="password" 
              name="password" 
              required 
              minLength={6}
              className="w-full rounded-lg border border-gray-300 p-2.5 text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition" 
              placeholder="••••••••" 
            />
          </div>

          {/* Submit Button */}
          <button 
            type="submit" 
            disabled={isPending}
            className="w-full mt-2 py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-blue-300 disabled:cursor-not-allowed transition"
          >
            {isPending ? 'Registering...' : 'Register My Tuition Center'}
          </button>
        </form>
        
      </div>
    </div>
  );
}