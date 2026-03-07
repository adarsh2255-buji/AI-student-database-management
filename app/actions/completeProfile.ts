'use server'

import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';

export async function completeProfile(formData: FormData) {
  const supabase = await createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  // Extract all the fields
  const dob = formData.get('dob') as string;
  const classGrade = formData.get('classGrade') as string;
  const schoolName = formData.get('schoolName') as string;
  const fatherName = formData.get('fatherName') as string;
  const motherName = formData.get('motherName') as string;
  const location = formData.get('location') as string;
  const address = formData.get('address') as string;
  const phoneNumber = formData.get('phoneNumber') as string;
  const whatsappNumber = formData.get('whatsappNumber') as string;

  // Save to database and flip the completion flag
  const { error } = await supabase
    .from('profiles')
    .update({
      dob,
      class_grade: classGrade,
      school_name: schoolName,
      father_name: fatherName,
      mother_name: motherName,
      location,
      address,
      phone_number: phoneNumber,
      whatsapp_number: whatsappNumber,
      is_profile_complete: true // <--- Unlocks the dashboard!
    })
    .eq('id', user.id);

  if (error) {
    return { error: error.message };
  }

  // Clear cache and send them to the dashboard
  revalidatePath('/dashboard');
  redirect('/dashboard');
}