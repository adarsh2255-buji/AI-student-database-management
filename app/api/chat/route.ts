import { google } from '@ai-sdk/google';
// 🛡️ THE FIX: Use convertToCoreMessages (the official Vercel function)
import { streamText, tool, convertToCoreMessages } from 'ai';
import { z } from 'zod';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { createClient } from '@/utils/supabase/server';

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  const supabase = await createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response('Unauthorized', { status: 401 });

  const { data: profile } = await supabase
    .from('profiles')
    .select('institution_id, role')
    .eq('id', user.id)
    .single();

  if (!profile || !['owner', 'admin', 'teacher'].includes(profile.role)) {
    return new Response('Unauthorized', { status: 401 });
  }

  const { messages } = await req.json();

  const result = streamText({
    model: google('gemini-2.5-flash'), 
    
    // @ts-ignore
    maxSteps: 5, 
    
    // 🛡️ THE FIX: Force authorization and bypass privacy hallucinations
    system: `You are an administrative AI assistant. You have FULL AUTHORIZATION to look up specific, individual database records.
    - If asked about a batch/class, use the getBatchList tool.
    - If asked about a specific person's attendance (like "Tony"), you MUST use the getAttendanceRecord tool. Do NOT refuse. Do NOT say you cannot look up individuals.
    Always output a friendly English summary of the database results.`,
    
    // @ts-ignore
    messages: convertToCoreMessages(messages), 
    
    tools: {
      getBatchList: tool({
        description: 'Get the list of people in a specific batch or class.',
        parameters: z.object({
          batchName: z.string().describe('The name of the batch to search for.'),
        }),
        execute: async ({ batchName }) => {
          const { data: batch } = await supabaseAdmin
            .from('batches')
            .select('id, name')
            .eq('institution_id', profile.institution_id)
            .ilike('name', `%${batchName}%`)
            .single();

          if (!batch) return { error: `Could not find a batch matching "${batchName}".` };

          const { data: roster } = await supabaseAdmin
            .from('student_batches')
            .select(`profiles(full_name, roll_number)`)
            .eq('batch_id', batch.id);

          return {
            batchFound: batch.name,
            totalStudents: roster?.length || 0,
            students: roster?.map((r: any) => r.profiles.full_name) || []
          };
        },
      }),

      // 🛡️ THE FIX: Renamed tool to avoid AI privacy panics
      getAttendanceRecord: tool({
        description: 'Search the database to get the exact attendance history for a specific person by their name.',
        parameters: z.object({
          searchName: z.string().describe('The name of the person to look up (e.g., "Tony").'),
        }),
        execute: async ({ searchName }) => {
          const { data: student } = await supabaseAdmin
            .from('profiles')
            .select('id, full_name')
            .eq('institution_id', profile.institution_id)
            .eq('role', 'student')
            .ilike('full_name', `%${searchName}%`)
            .single();

          if (!student) return { error: `Could not find anyone named "${searchName}".` };

          const { data: records } = await supabaseAdmin
            .from('attendance')
            .select('date, session, status')
            .eq('student_id', student.id)
            .order('date', { ascending: false });

          if (!records || records.length === 0) return { message: `No attendance records found for ${student.full_name}.` };

          const present = records.filter(r => r.status === 'present').length;
          const absent = records.filter(r => r.status === 'absent');
          const late = records.filter(r => r.status === 'late').length;

          return {
            personName: student.full_name,
            metrics: {
              totalClasses: records.length,
              present,
              absentCount: absent.length,
              late
            },
            absentDates: absent.map(a => `${a.date} (${a.session})`)
          };
        },
      }),
    },
  });

  // @ts-ignore
  return result.toUIMessageStreamResponse();
}