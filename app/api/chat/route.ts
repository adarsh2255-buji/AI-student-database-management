import { google } from '@ai-sdk/google';
import { streamText, convertToModelMessages } from 'ai';
import { z } from 'zod';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { createClient } from '@/utils/supabase/server';

// Initialize Admin Client for secure, backend data fetching
const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  const supabase = await createClient();
  
  // 1. Authenticate the user asking the question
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

  // 2. Extract the chat messages from the frontend
  const { messages } = await req.json();

  // 3. 🧠 Initialize the AI with Tools
  const result = streamText({
    model: google('gemini-2.5-flash'), 
    // @ts-ignore
    maxSteps: 5,
    
    system: `You are an intelligent assistant for a tuition center. Your job is to help teachers and administrators quickly access student information.

CRITICAL INSTRUCTIONS:
1. Use tools to get real data from the database - do NOT make up information
2. After each tool execution, IMMEDIATELY provide a clear response to the user
3. Always include formatted text in your response - never respond with just tool results
4. Format information nicely using bullet points, tables, or sections
5. If a tool returns no results or an error, explain this clearly to the user

Your responses must be helpful, clear, and always include text content for the user.`,
    messages: await convertToModelMessages(messages),
    tools: {
      
      // 🛠️ TOOL 1: Get students in a specific batch
      getBatchList: {
        description: 'Get the list of students in a specific batch or class (e.g., "Class X Boys").',
        inputSchema: z.object({
          batchName: z.string().describe('The name of the batch or class to search for.'),
        }),
        execute: async ({ batchName }: { batchName: string }) => {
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
      },

      // 🛠️ TOOL 2: Get attendance history for a specific student
      getStudentAttendance: {
        description: 'Get the exact attendance history and absent dates for a specific student.',
        inputSchema: z.object({
          studentName: z.string().describe('The full or partial name of the student.'),
        }),
        execute: async ({ studentName }: { studentName: string }) => {
          const { data: student } = await supabaseAdmin
            .from('profiles')
            .select('id, full_name')
            .eq('institution_id', profile.institution_id)
            .eq('role', 'student')
            .ilike('full_name', `%${studentName}%`)
            .single();

          if (!student) return { error: `Could not find a student named "${studentName}".` };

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
            studentName: student.full_name,
            metrics: {
              totalClasses: records.length,
              present,
              absentCount: absent.length,
              late
            },
            absentDates: absent.map(a => `${a.date} (${a.session})`)
          };
        },
      },
    },
  });

  // 4. Stream the response directly back to the UI
  return result.toUIMessageStreamResponse();
}