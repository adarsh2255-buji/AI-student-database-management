'use server'

import { createClient as createAdminClient } from '@supabase/supabase-js';
import { createClient } from '@/utils/supabase/server';

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function registerTuitionCenter(formData: FormData) {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  
  // Checking common variations just in case!
  const ownerName = (formData.get('ownerName') || formData.get('name') || '') as string;
  const institutionName = (formData.get('institutionName') || formData.get('institution') || '') as string;

  // SAFETY CHECK: Stop the crash before it happens
  if (!institutionName || institutionName.trim() === '') {
    return { error: "Institution Name is missing from the form data!" };
  }

  // --- Generate the 3-Letter Prefix Code ---
  const cleanName = institutionName.replace(/[^a-zA-Z]/g, '').toUpperCase();
  const prefixCode = (cleanName.substring(0, 3) || 'ACA').padEnd(3, 'X');

  // 1. Create the user in Auth
  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (authError) return { error: authError.message };
  const userId = authData.user.id;

  // 2. Create the Institution with the new prefix code
  const { data: instData, error: instError } = await supabaseAdmin
    .from('institutions')
    .insert([{
      name: institutionName,
      owner_id: userId,
      prefix_code: prefixCode, 
      student_counter: 0       
    }])
    .select('id')
    .single();

  if (instError) {
    await supabaseAdmin.auth.admin.deleteUser(userId);
    return { error: instError.message };
  }

  // 3. Create the Owner Profile
  const { error: profileError } = await supabaseAdmin
    .from('profiles')
    .insert([{
      id: userId,
      institution_id: instData.id,
      full_name: ownerName,
      role: 'owner',
      approval_status: 'approved'
    }]);

  if (profileError) return { error: profileError.message };

  // 4. Log the user in immediately
  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError) {
    return { error: "Registered, but failed to sign in: " + signInError.message };
  }

  return { success: true };
}