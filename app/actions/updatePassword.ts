'use server'

import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache'; // <-- 1. Import this!

export async function updatePassword(formData: FormData) {
  const supabase = await createClient();
  
  const newPassword = formData.get('newPassword') as string;
  const confirmPassword = formData.get('confirmPassword') as string;

  if (newPassword.length < 6) {
    return { error: "Password must be at least 6 characters long." };
  }

  if (newPassword !== confirmPassword) {
    return { error: "Passwords do not match." };
  }

  // 1. Update the password securely in Supabase Auth
  const { error: authError } = await supabase.auth.updateUser({
    password: newPassword
  });

  if (authError) {
    return { error: authError.message };
  }

  // 2. Get the current user ID
  const { data: { user } } = await supabase.auth.getUser();

  if (user) {
    // 3. Turn off the "Temporary Password" flag in their profile
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ is_password_temporary: false })
      .eq('id', user.id);
      
    if (updateError) {
      return { error: "Failed to update profile: " + updateError.message };
    }
  }

  // 4. THE FIX: Tell Next.js to fetch fresh data for the dashboard
  revalidatePath('/dashboard');
  
  // 5. Send them to their Dashboard!
  redirect('/dashboard');
}