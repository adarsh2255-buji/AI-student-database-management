'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { completeProfile } from '@/app/actions/completeProfile';

export default function CompleteProfilePage() {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // State for the form fields to handle the "Same as Phone" logic
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [sameAsPhone, setSameAsPhone] = useState(false);

  // Fetch their name to autofill it
  useEffect(() => {
    async function fetchProfile() {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase.from('profiles').select('full_name').eq('id', user.id).single();
        if (data) setFullName(data.full_name);
      }
    }
    fetchProfile();
  }, []);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setPhone(val);
    if (sameAsPhone) setWhatsapp(val);
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const isChecked = e.target.checked;
    setSameAsPhone(isChecked);
    if (isChecked) setWhatsapp(phone);
  };

  async function handleSubmit(formData: FormData) {
    setIsPending(true);
    setError(null);
    const result = await completeProfile(formData);
    if (result?.error) {
      setError(result.error);
      setIsPending(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-3xl mx-auto bg-white p-8 rounded-2xl shadow-xl border border-gray-100">
        
        <div className="mb-8 border-b border-gray-100 pb-6">
          <h1 className="text-2xl font-bold text-gray-900">Complete Your Profile</h1>
          <p className="text-gray-500">Please provide your details to access your learning dashboard.</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-lg text-sm border border-red-200">
            {error}
          </div>
        )}

        <form action={handleSubmit} className="space-y-6">
          
          {/* Section 1: Personal Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name</label>
              <input type="text" disabled value={fullName} className="w-full  p-3 border border-gray-200 rounded-lg bg-gray-50 text-black cursor-not-allowed" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Date of Birth</label>
              <input name="dob" type="date" required className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-900" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Class / Grade</label>
              <select name="classGrade" required className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 bg-white">
                <option value="">Select your class...</option>
                <option value="Class VIII">Class VIII</option>
                <option value="Class IX">Class IX</option>
                <option value="Class X">Class X</option>
                <option value="Class XI">Class XI</option>
                <option value="Class XII">Class XII</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">School Name</label>
              <input name="schoolName" type="text" required placeholder="e.g. St. Mary's High School" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-900" />
            </div>
          </div>

          <hr className="border-gray-100" />

          {/* Section 2: Family & Location */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Father's Name</label>
              <input name="fatherName" type="text" required className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-900" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Mother's Name</label>
              <input name="motherName" type="text" required className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-900" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1">Location / City</label>
              <input name="location" type="text" required placeholder="e.g. Kulasekharapuram" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-900" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1">Full Address</label>
              <textarea name="address" rows={3} required className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 resize-none"></textarea>
            </div>
          </div>

          <hr className="border-gray-100" />

          {/* Section 3: Contact Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-blue-50/50 p-6 rounded-xl border border-blue-100">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Primary Phone Number</label>
              <input name="phoneNumber" type="tel" required value={phone} onChange={handlePhoneChange} placeholder="10-digit number" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-900" />
            </div>
            <div>
              <div className="flex justify-between items-end mb-1">
                <label className="block text-sm font-semibold text-gray-700">WhatsApp Number</label>
                <label className="flex items-center text-xs text-blue-700 cursor-pointer">
                  <input type="checkbox" checked={sameAsPhone} onChange={handleCheckboxChange} className="mr-1.5 rounded text-blue-600 focus:ring-blue-500" />
                  Same as Phone
                </label>
              </div>
              <input name="whatsappNumber" type="tel" required value={whatsapp} onChange={(e) => { setWhatsapp(e.target.value); setSameAsPhone(false); }} placeholder="10-digit WhatsApp number" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-900" />
            </div>
          </div>

          <button type="submit" disabled={isPending} className="w-full bg-blue-600 text-white font-bold py-4 rounded-xl hover:bg-blue-700 transition disabled:bg-blue-300 mt-8 text-lg shadow-sm">
            {isPending ? 'Saving Profile...' : 'Save Profile & Go to Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}