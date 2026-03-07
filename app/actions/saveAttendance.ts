'use server'

import { createClient as createAdminClient } from '@supabase/supabase-js';
import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';

// Initialize the Admin Client to securely bypass RLS
const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// We define exactly what the Client UI will send us
type AttendancePayload = {
  batchId: string;
  date: string;
  session: string;
  attendanceData: { studentId: string; status: 'present' | 'absent' | 'late' }[];
};

export async function saveAttendance(payload: AttendancePayload) {
  const supabase = await createClient();

  // 1. Verify who is making the request
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: profile } = await supabase
    .from('profiles')
    .select('institution_id, role')
    .eq('id', user.id)
    .single();

  // 🛡️ RBAC Check: Owners, Admins, and Teachers can all take attendance
  if (!profile || !['owner', 'admin', 'teacher'].includes(profile.role)) {
    return { error: "Permission denied." };
  }

  if (!payload.batchId || !payload.date || !payload.session || !payload.attendanceData.length) {
    return { error: "Missing required attendance data." };
  }

  // 2. Format the data into an array of rows for Supabase
  const records = payload.attendanceData.map(record => ({
    institution_id: profile.institution_id,
    batch_id: payload.batchId,
    student_id: record.studentId,
    date: payload.date,
    session: payload.session,
    status: record.status,
    recorded_by: user.id // 👈 This silently logs WHO took the attendance!
  }));

  // 3. UPSERT the data (Inserts new records, or Updates existing ones if editing)
  const { error } = await supabaseAdmin
    .from('attendance')
    .upsert(records, {
      onConflict: 'batch_id, student_id, date, session' // The exact UNIQUE rule we created
    });

  if (error) {
    console.error("Failed to save attendance:", error);
    return { error: error.message };
  }

  // Refresh the page so the UI updates
  revalidatePath('/dashboard/attendance');
  
  return { success: true };
}