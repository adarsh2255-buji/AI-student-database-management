'use server'

import { createClient as createAdminClient } from '@supabase/supabase-js';

// We MUST use the Admin client here because the student isn't logged in yet,
// and we need to bypass RLS to read/update the institution's counter safely.
const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function registerStudent(formData: FormData) {
  const fullName = formData.get('fullName') as string;
  const dob = formData.get('dob') as string; // Expecting format: YYYY-MM-DD
  const institutionId = formData.get('institutionId') as string;

  if (!fullName || !dob || !institutionId) {
    return { error: "Missing required fields." };
  }

  // 1. Fetch the Institution's Prefix and Counter
  const { data: instData, error: instError } = await supabaseAdmin
    .from('institutions')
    .select('prefix_code, student_counter')
    .eq('id', institutionId)
    .single();

  if (instError || !instData) return { error: "Institution not found." };

  // 2. Generate the Roll Number (e.g., SMA + 001)
  const nextCounter = (instData.student_counter || 0) + 1;
  const paddedCounter = String(nextCounter).padStart(3, '0');
  const rollNumber = `${instData.prefix_code}${paddedCounter}`;

  // 3. Generate the Temporary Password (FirstName + Year)
  // Extract first name and remove spaces/special chars
  const firstName = fullName.split(' ')[0].replace(/[^a-zA-Z]/g, ''); 
  const year = dob.split('-')[0]; // Extract YYYY from YYYY-MM-DD
  const shortYear = year.substring(2, 4); // Get the '97' from '1997'
  const generatedPassword = `${firstName}${shortYear}`;

  // 4. Create the "Hidden" Email for Supabase
  const hiddenEmail = `${rollNumber.toLowerCase()}@edigrad.com`;

  // 5. Create the Auth User
  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email: hiddenEmail,
    password: generatedPassword,
    email_confirm: true, // Auto-confirm so they don't need to click a link
  });

  if (authError) return { error: authError.message };
  const userId = authData.user.id;

  // 6. Create the Student Profile
 // Inside registerStudent.ts
  const { error: profileError } = await supabaseAdmin
    .from('profiles')
    .insert([{
      id: userId,
      institution_id: institutionId,
      full_name: fullName,
      dob: dob,
      role: 'student', // <--- MAKE SURE THIS IS HERE!
      approval_status: 'pending'
    }]);

  // Rollback if profile fails
  if (profileError) {
    await supabaseAdmin.auth.admin.deleteUser(userId); 
    return { error: profileError.message };
  }

  // 7. Securely Update the Institution's Counter
  await supabaseAdmin
    .from('institutions')
    .update({ student_counter: nextCounter })
    .eq('id', institutionId);

  // 8. Return the credentials to display the "Ticket" to the user
  // Notice we are NOT logging them in yet! They are pending.
  return { 
    success: true, 
    rollNumber, 
    generatedPassword 
  };
}