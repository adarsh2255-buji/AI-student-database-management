'use server'

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';

export async function approveStudent(studentId: string) {
  const supabase = await createClient();

  // 1. Authenticate
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  // 2. Get the OWNER'S profile (The Source of Truth)
  // We use this ID because this is what the Dashboard uses!
  const { data: ownerProfile } = await supabase
    .from('profiles')
    .select('institution_id, role')
    .eq('id', user.id)
    .single();

  if (!ownerProfile || ownerProfile.role !== 'owner') {
    return { error: "Permission denied. You are not an owner." };
  }

  const institutionId = ownerProfile.institution_id;
  console.log("Approving student for Institution ID:", institutionId);

  // 3. Perform the Update
  // We strictly check that the student belongs to the SAME institution as the owner
  const { error, count } = await supabase // <--- capture 'count' to debug!
    .from('profiles')
    .update({ approval_status: 'approved' })
    .eq('id', studentId)
    .eq('institution_id', institutionId) 
    .select(); // <--- Adding select() forces it to return the updated rows count

  if (error) {
    console.error("Update Error:", error);
    return { error: error.message };
  }

  // 4. The "Ghost Data" Check
  // If count is 0, it means the ID didn't match or RLS hid the row.
  if (count === 0) {
    console.error("Zero rows updated! ID Mismatch or Policy Error.");
    return { error: "Could not find student. Please refresh and try again." };
  }

  console.log("Success! Student status updated.");
  revalidatePath('/dashboard');
  
  return { success: true };
}