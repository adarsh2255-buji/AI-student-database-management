'use server'

import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';

export async function login(formData: FormData) {
  const supabase = await createClient();
  
  const identifier = formData.get('identifier') as string;
  const password = formData.get('password') as string;

  if (!identifier || !password) {
    return { error: "Please provide both login ID and password." };
  }

  // --- THE SMART ROUTER ---
  let emailToUse = identifier.trim();
  
  // If there is no '@' symbol, we assume it's a student Registration Number
  // So we append your domain to match the hidden email we created during registration
  if (!emailToUse.includes('@')) {
    emailToUse = `${emailToUse.toLowerCase()}@edigrad.com`;
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: emailToUse,
    password: password,
  });

  if (error) {
    return { error: "Invalid login credentials." };
  }

  // Success! Send them to the dashboard gateway
  redirect('/dashboard');
}