'use client';

import { login } from '@/app/actions/login';
import { useState } from 'react';

export default function LoginPage() {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // This wrapper handles the server response
  async function handleSubmit(formData: FormData) {
    setIsPending(true);
    setError(null);

    // Call the server action
    // Note: If the login is successful, the server throws a "Redirect" error
    // which Next.js handles automatically. We only need to catch "real" errors.
    const result = await login(formData);

    if (result?.error) {
      setError(result.error);
      setIsPending(false); // Stop loading so they can try again
    }
    // If no error, the redirect in login.ts will take over!
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white p-8 rounded-xl shadow-lg border border-gray-100">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Welcome Back</h1>
          <p className="text-gray-500 mt-2">Sign in to your account</p>
        </div>

        {/* ERROR MESSAGE DISPLAY */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-md text-sm border border-red-200">
            {error}
          </div>
        )}

        {/* UPDATED: We use handleSubmit here! */}
        <form action={handleSubmit} className="space-y-4">
          
       {/* Change the name to "identifier" and type to "text" */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Email or Registration No.</label>
        <input 
          name="identifier" 
          type="text" 
          required 
          className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-black" 
          placeholder="owner@email.com or ACA001" 
        />
      </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input 
              name="password" 
              type="password" 
              required 
              className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-black" 
              placeholder="••••••••" 
            />
          </div>

          <button 
            type="submit" 
            disabled={isPending}
            className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition disabled:bg-blue-300"
          >
            {isPending ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-500">
          Don't have an institution? <a href="/register" className="text-blue-600 font-medium hover:underline">Register here</a>
        </div>
      </div>
    </div>
  );
}