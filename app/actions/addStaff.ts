'use server'

import { createClient as createAdminClient } from '@supabase/supabase-js';
import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';

// We use the Admin Client to create users without logging the current Owner out
const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function addStaff(formData: FormData) {
  const supabase = await createClient();

  // 1. Verify the current user is actually the Owner
  const { data: { user: currentUser } } = await supabase.auth.getUser();
  if (!currentUser) return { error: "Not authenticated" };

  const { data: ownerProfile } = await supabase
    .from('profiles')
    .select('role, institution_id')
    .eq('id', currentUser.id)
    .single();

  if (ownerProfile?.role !== 'owner') {
    return { error: "Unauthorized. Only institution owners can add staff." };
  }

  // 2. Get the form data
  const fullName = formData.get('fullName') as string;
  const email = formData.get('email') as string;
  const role = formData.get('role') as string; // 'admin', 'teacher', or 'staff'

  if (!fullName || !email || !role) {
    return { error: "Missing required fields." };
  }

  // 3. Set a standard temporary password for all new staff
  const temporaryPassword = "Welcome2026!"; 

  // 4. Create the Auth User
  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email: email.trim(),
    password: temporaryPassword,
    email_confirm: true, // Auto-confirm so they don't need to click a link
  });

  if (authError) return { error: authError.message };
  const newUserId = authData.user.id;

  // 5. Create the Staff Profile
  const { error: profileError } = await supabaseAdmin
    .from('profiles')
    .insert([{
      id: newUserId,
      institution_id: ownerProfile.institution_id,
      full_name: fullName,
      role: role,
      approval_status: 'approved', // Staff bypass the waiting room automatically!
      is_password_temporary: true  // Forces them to change the password on first login
    }]);

  // 6. Rollback if profile creation fails
  if (profileError) {
    await supabaseAdmin.auth.admin.deleteUser(newUserId);
    return { error: profileError.message };
  }

  // 7. Tell Next.js to refresh the dashboard so the new staff member appears in the list
  revalidatePath('/dashboard');
  
  return { success: true, temporaryPassword };
}