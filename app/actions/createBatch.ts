'use server'

import { createClient as createAdminClient } from '@supabase/supabase-js';
import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

// Initialize the Admin Client to bypass RLS for secure backend operations
const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function createBatch(formData: FormData) {
  const supabase = await createClient();

  // 1. Verify who is making the request using the normal client
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: profile } = await supabase
    .from('profiles')
    .select('institution_id, role')
    .eq('id', user.id)
    .single();

  if (!profile || (profile.role !== 'owner' && profile.role !== 'admin')) {
    return { error: "Permission denied." };
  }

  // 2. Extract the Form Data
  const name = formData.get('name') as string;
  const batchType = formData.get('batchType') as string;
  
  const studentIdsRaw = formData.get('studentIds') as string;
  const studentIds: string[] = studentIdsRaw ? JSON.parse(studentIdsRaw) : [];

  if (!name || !batchType) return { error: "Batch Name and Type are required." };

  // 3. 🚀 Create the Batch using the ADMIN CLIENT
  const { data: batch, error: batchError } = await supabaseAdmin
    .from('batches')
    .insert([{
      institution_id: profile.institution_id,
      name,
      batch_type: batchType
    }])
    .select('id')
    .single();

  if (batchError) return { error: batchError.message };

  // 4. Connect Students to the Batch using the ADMIN CLIENT
  if (studentIds.length > 0) {
    const studentBatchRecords = studentIds.map(studentId => ({
      batch_id: batch.id,
      student_id: studentId
    }));

    const { error: mappingError } = await supabaseAdmin
      .from('student_batches')
      .insert(studentBatchRecords);

    if (mappingError) {
      console.error("Failed to map students:", mappingError);
      return { error: "Batch created, but failed to add some students." };
    }
  }

  // 5. Success! Refresh dashboard and redirect
  revalidatePath('/dashboard');
  redirect('/dashboard');
}