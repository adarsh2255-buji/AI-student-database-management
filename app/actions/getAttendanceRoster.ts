'use server'

import { createClient as createAdminClient } from '@supabase/supabase-js';
import { createClient } from '@/utils/supabase/server';

export async function getAttendanceRoster(batchId: string, date: string, session: string) {
  const supabase = await createClient();

  // 1. Authenticate user
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  // 2. Initialize Admin Client to bypass RLS securely
  const supabaseAdmin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // 3. Fetch the Students in the selected batch
  const { data: rosterData, error: rosterError } = await supabaseAdmin
    .from('student_batches')
    .select(`
      student_id,
      profiles!inner(id, full_name, roll_number)
    `)
    .eq('batch_id', batchId);

  if (rosterError) return { error: rosterError.message };

  // Format and sort the students alphabetically
  const students = rosterData?.map((row: any) => row.profiles) || [];
  students.sort((a: any, b: any) => a.full_name.localeCompare(b.full_name));

  // 4. Fetch Existing Attendance (if they are editing a previous entry)
  const { data: existingRecords } = await supabaseAdmin
    .from('attendance')
    .select('student_id, status')
    .eq('batch_id', batchId)
    .eq('date', date)
    .eq('session', session);

  // Return the clean data to the frontend
  return { 
    students, 
    existingRecords: existingRecords || [] 
  };
}