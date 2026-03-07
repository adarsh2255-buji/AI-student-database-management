import { createClient as createAdminClient } from '@supabase/supabase-js';
import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';
import AttendanceClient from './AttendanceClient';

export const dynamic = 'force-dynamic';

export default async function AttendancePage() {
  const supabase = await createClient();

  // 1. Verify User and Role
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('institution_id, role')
    .eq('id', user.id)
    .single();

  // 🛡️ Gatekeeper: Owners, Admins, and Teachers ONLY
  if (!profile || !['owner', 'admin', 'teacher'].includes(profile.role)) {
    redirect('/dashboard');
  }

  // 2. Fetch Active Batches using Admin Client (Bypasses RLS so Teachers can see all batches)
  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data: batches } = await supabaseAdmin
    .from('batches')
    .select('id, name, batch_type')
    .eq('institution_id', profile.institution_id)
    .order('name');

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-2">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Attendance Register</h1>
            <p className="text-gray-600">Mark student presence, absence, and late arrivals.</p>
          </div>
          <a href="/dashboard" className="text-sm font-semibold text-gray-600 hover:text-gray-900 flex items-center gap-1 bg-white px-4 py-2 rounded-lg border shadow-sm">
            &larr; Back to Dashboard
          </a>
        </div>

        {/* The Interactive Client UI */}
        <AttendanceClient batches={batches || []} />
        
      </div>
    </div>
  );
}