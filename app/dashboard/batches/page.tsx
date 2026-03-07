import { createClient as createAdminClient } from '@supabase/supabase-js';
import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';
import CreateBatchForm from './CreateBatchForm';

export const dynamic = 'force-dynamic'; // <-- Add this!

export default async function BatchesPage() {
  const supabase = await createClient();

  // 1. Auth Check
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('institution_id, role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'owner' && profile?.role !== 'admin') {
    redirect('/dashboard');
  }
// 2. 🚀 Initialize Admin Client (Bypasses the RLS Firewall)
  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
  // 2. Fetch all Approved & Profile-Completed Students for this institution
// 🔍 The X-Ray Query: Get everyone with the role 'student' regardless of institution
// Remove the X-Ray query and put this back!
// 3. Fetch Students using the Admin Client
  const { data: students } = await supabaseAdmin
    .from('profiles')
    .select('id, full_name, class_grade, roll_number')
    .eq('institution_id', profile.institution_id)
    .eq('role', 'student')
    .eq('approval_status', 'approved')
    .eq('is_profile_complete', true)
    .order('full_name');

  console.log("🔍 X-RAY STUDENTS:", students);
  console.log("MY ADMIN INSTITUTION ID:", profile?.institution_id);


  // 3. Fetch all Teachers
  // const { data: teachers } = await supabase
  //   .from('profiles')
  //   .select('id, full_name')
  //   .eq('institution_id', profile.institution_id)
  //   .in('role', ['teacher', 'admin', 'owner'])
  //   .order('full_name');

   

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Batch Management</h1>
            <p className="text-gray-600">Create classes and assign students</p>
          </div>
          <a href="/dashboard" className="text-sm font-semibold text-gray-600 hover:text-gray-900 flex items-center gap-1 bg-white px-4 py-2 rounded-lg border shadow-sm">
            &larr; Back to Dashboard
          </a>
        </div>

        <CreateBatchForm students={students || []} />
      </div>
    </div>
  );
}