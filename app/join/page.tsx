'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { registerStudent } from '@/app/actions/registerStudent';

export default function StudentJoinPage() {
  const searchParams = useSearchParams();
  const institutionId = searchParams.get('id'); // Grabs the ID from the invite link

  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // This state holds the credentials once the server generates them
  const [ticket, setTicket] = useState<{ rollNumber: string, generatedPassword: string } | null>(null);

  async function handleSubmit(formData: FormData) {
    if (!institutionId) {
      setError("Invalid joining link. Missing institution ID.");
      return;
    }

    setIsPending(true);
    setError(null);
    
    // Attach the institution ID securely before sending to the server
    formData.append('institutionId', institutionId);

    const result = await registerStudent(formData);

    if (result?.error) {
      setError(result.error);
    } else if (result?.success && result.rollNumber && result.generatedPassword) {
      // Success! Save the credentials to trigger the Ticket View
      setTicket({
        rollNumber: result.rollNumber,
        generatedPassword: result.generatedPassword
      });
    }
    setIsPending(false);
  }

  // ==========================================
  // VIEW 1: THE TICKET (Shown AFTER success)
  // ==========================================
  if (ticket) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-xl border border-green-100 text-center relative overflow-hidden">
          {/* Decorative Header */}
          <div className="absolute top-0 left-0 w-full h-2 bg-green-500"></div>
          
          <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
          </div>
          
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Registration Complete!</h1>
          <p className="text-gray-500 mb-6">Your profile has been created. Please write down your login details securely.</p>

          {/* The Credentials Box */}
          <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl p-6 mb-6">
            <div className="mb-4">
              <p className="text-xs text-gray-500 uppercase tracking-wider font-bold mb-1">Registration No. (Login ID)</p>
              <p className="text-2xl font-black text-blue-700 tracking-widest">{ticket.rollNumber}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider font-bold mb-1">Temporary Password</p>
              <p className="text-xl font-bold text-gray-800">{ticket.generatedPassword}</p>
            </div>
          </div>

          <div className="bg-yellow-50 text-yellow-800 p-4 rounded-lg text-sm mb-6 border border-yellow-200">
            <strong>⏳ Pending Approval:</strong> You cannot log in until the center administrator approves your account.
          </div>

          <a href="/login" className="block w-full bg-gray-900 text-white font-bold py-3 rounded-lg hover:bg-gray-800 transition">
            Go to Login Page
          </a>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW 2: THE FORM (Shown initially)
  // ==========================================
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white p-8 rounded-xl shadow-lg border border-gray-100">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Student Enrollment</h1>
          <p className="text-gray-500 mt-2">Enter your details to generate your ID</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-lg text-sm border border-red-200">
            {error}
          </div>
        )}

        <form action={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name</label>
            <input 
              name="fullName" 
              type="text" 
              required 
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-black" 
              placeholder="e.g., Adarsh SR" 
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Date of Birth</label>
            <input 
              name="dob" 
              type="date" 
              required 
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-black" 
            />
          </div>

          <button 
            type="submit" 
            disabled={isPending || !institutionId}
            className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition disabled:bg-blue-300 mt-4"
          >
            {isPending ? 'Generating ID...' : 'Generate Student ID'}
          </button>
        </form>
      </div>
    </div>
  );
}