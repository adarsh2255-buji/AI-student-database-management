import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';
import { approveStudent } from '@/app/actions/approveStudent';
import { addStaff } from '@/app/actions/addStaff';

export default async function DashboardPage() {
  const supabase = await createClient();

  // 1. Auth Check
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  // 2. Gatekeeper 1: Pending Students get kicked to waiting room
  if (profile?.role === 'student' && profile?.approval_status !== 'approved') {
    redirect('/waiting-room');
  }

  // 3. Gatekeeper 2: ANYONE with a temporary password must change it
  if (profile?.is_password_temporary) {
    redirect('/update-password');
  }

  // 4. Gatekeeper 3: Students MUST complete their profile
  if (profile?.role === 'student' && !profile?.is_profile_complete) {
    redirect('/complete-profile');
  }

  // 5. 👑 ENTERPRISE ROLE ROUTER
  if (profile?.role === 'student') {
    return <StudentDashboard profile={profile} />;
  } else if (profile?.role === 'owner' || profile?.role === 'admin') {
    return <AdminCommandCenter profile={profile} user={user} />;
  } else if (profile?.role === 'teacher') {
    return <TeacherDashboard profile={profile} />;
  } else {
    // Fallback for basic 'staff' (e.g., receptionists or janitorial staff if added later)
    return <StaffDashboard profile={profile} />;
  }
}

// ==========================================
// 👨‍🏫 VIEW 4: THE TEACHER DASHBOARD (NEW)
// ==========================================
function TeacherDashboard({ profile }: { profile: any }) {
  return (
    <div className="min-h-screen bg-blue-50 p-8">
      <div className="max-w-5xl mx-auto space-y-8">
        
        <div className="flex justify-between items-center bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Teacher Portal</h1>
            <p className="text-gray-500">Welcome back, <span className="font-semibold text-blue-600">{profile.full_name}</span></p>
          </div>
          <SignOutButton />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <a href="/dashboard/attendance" className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:border-blue-300 transition block group">
            <h2 className="text-xl font-bold text-gray-900 group-hover:text-blue-600">📝 Take Attendance</h2>
            <p className="text-gray-500 mt-2 text-sm">Select a batch and mark student presence.</p>
          </a>
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:border-blue-300 transition cursor-pointer group">
            <h2 className="text-xl font-bold text-gray-900 group-hover:text-blue-600">📊 Add Marks</h2>
            <p className="text-gray-500 mt-2 text-sm">Enter exam results and performance metrics.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 👑 & 🛡️ VIEW 2: ADMIN & OWNER COMMAND CENTER
// ==========================================
async function AdminCommandCenter({ profile, user }: { profile: any, user: any }) {
  const supabase = await createClient();
  const isOwner = profile.role === 'owner';

  // Fetch Pending Students (Both Admins and Owners can do this)
  const { data: pendingStudents } = await supabase
    .from('profiles')
    .select('*')
    .eq('institution_id', profile.institution_id)
    .eq('approval_status', 'pending');

  // Fetch Active Batches (Both Admins and Owners can do this)
  const { data: batches } = await supabase
    .from('batches')
    .select(`id, name, batch_type, student_batches (count)`)
    .eq('institution_id', profile.institution_id)
    .order('created_at', { ascending: false });

  // 🔒 ONLY fetch Staff Members if the user is the Owner
  let staffMembers: any[] = [];
  if (isOwner) {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('institution_id', profile.institution_id)
      .in('role', ['admin', 'teacher', 'staff'])
      .order('full_name', { ascending: true });
    staffMembers = data || [];
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex justify-between items-center bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {isOwner ? "Owner Command Center" : "Admin Command Center"}
            </h1>
            <p className="text-gray-500">Managing: <span className="font-semibold text-blue-600">Your Institution</span></p>
          </div>
          <div className="flex items-center gap-4">
            <a href="/dashboard/batches" className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-bold transition shadow-sm">
              + Create New Batch
            </a>
            <SignOutButton />
          </div>
        </div>

        {/* ACTIVE BATCHES */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
            <h2 className="text-lg font-bold text-gray-800">Active Batches</h2>
            <span className="bg-blue-100 text-blue-800 text-xs px-3 py-1 rounded-full font-bold">
              {batches?.length || 0} Total
            </span>
          </div>
          
          {(!batches || batches.length === 0) ? (
            <div className="p-10 text-center text-gray-500">No batches created yet. Click "Create New Batch" above to start.</div>
          ) : (
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {batches.map((batch: any) => {
                const studentCount = batch.student_batches?.[0]?.count || 0;
                return (
                  <div key={batch.id} className="border border-gray-200 rounded-xl p-5 hover:shadow-md transition bg-white group">
                    <div className="flex justify-between items-start mb-4">
                      <h3 className="font-bold text-lg text-gray-900 group-hover:text-blue-600 transition">{batch.name}</h3>
                      <span className="bg-gray-100 text-gray-700 text-xs px-2.5 py-1 rounded font-semibold uppercase tracking-wide">
                        {batch.batch_type}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600 text-sm font-medium">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                      {studentCount} {studentCount === 1 ? 'Student' : 'Students'} Enrolled
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* PENDING STUDENTS */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
            <h2 className="text-lg font-bold text-gray-800">Pending Student Applications</h2>
            <span className="bg-yellow-100 text-yellow-800 text-xs px-3 py-1 rounded-full font-bold">
              {pendingStudents?.length || 0} Waiting
            </span>
          </div>
          
          {(!pendingStudents || pendingStudents.length === 0) ? (
            <div className="p-10 text-center text-gray-500">No new student applications.</div>
          ) : (
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-gray-500 text-sm uppercase">
                <tr>
                  <th className="p-4">Name</th>
                  <th className="p-4">Roll No.</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {pendingStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-gray-50">
                    <td className="p-4 font-medium text-gray-900">{student.full_name}</td>
                    <td className="p-4 text-blue-600 font-mono text-sm">{student.roll_number}</td>
                    <td className="p-4">
                      <form action={approveStudent.bind(null, student.id)}>
                        <button className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition shadow-sm">
                          Approve
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* 🔒 OWNER ONLY: STAFF MANAGEMENT */}
        {isOwner && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden h-fit">
              <div className="p-6 border-b border-gray-100 bg-gray-50">
                <h2 className="text-lg font-bold text-gray-800">Add New Staff</h2>
              </div>
              <div className="p-6">
                <form action={addStaff} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name</label>
                    <input name="fullName" type="text" required className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-900" placeholder="Jane Doe" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Email Address</label>
                    <input name="email" type="email" required className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-900" placeholder="jane@example.com" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Designation / Role</label>
                    <select name="role" className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white text-gray-900">
                      <option value="teacher">Teacher</option>
                      <option value="admin">Administrator</option>
                      <option value="staff">Support Staff</option>
                    </select>
                  </div>
                  <div className="bg-blue-50 p-3 rounded-lg border border-blue-100 mt-4">
                    <p className="text-xs text-blue-800">
                      <strong>Note:</strong> Tell them to log in with their email and the temporary password: <code className="font-bold bg-white px-1 rounded">Welcome2026!</code>
                    </p>
                  </div>
                  <button type="submit" className="w-full bg-gray-900 text-white font-bold py-2.5 rounded-lg hover:bg-gray-800 transition">
                    Create Staff Account
                  </button>
                </form>
              </div>
            </div>

            <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                <h2 className="text-lg font-bold text-gray-800">Staff Directory</h2>
              </div>
              {(!staffMembers || staffMembers.length === 0) ? (
                <div className="p-10 text-center text-gray-500">No staff members added yet.</div>
              ) : (
                <table className="w-full text-left">
                  <thead className="bg-gray-50 text-gray-500 text-sm uppercase border-b border-gray-100">
                    <tr>
                      <th className="p-4">Name</th>
                      <th className="p-4">Role</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {staffMembers.map((staff) => (
                      <tr key={staff.id} className="hover:bg-gray-50">
                        <td className="p-4 font-medium text-gray-900">{staff.full_name}</td>
                        <td className="p-4">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider
                            ${staff.role === 'admin' ? 'bg-purple-100 text-purple-700' : 
                              staff.role === 'teacher' ? 'bg-blue-100 text-blue-700' : 
                              'bg-gray-100 text-gray-700'}`}>
                            {staff.role}
                          </span>
                        </td>
                        <td className="p-4">
                          {staff.is_password_temporary ? (
                            <span className="text-yellow-600 text-sm font-medium flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-yellow-500"></span> Pending Setup
                            </span>
                          ) : (
                            <span className="text-green-600 text-sm font-medium flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-green-500"></span> Active
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

// ==========================================
// 🎓 VIEW 1: THE STUDENT DASHBOARD
// ==========================================
// ... (Paste your existing StudentDashboard component here) ...

// ==========================================
// 📋 VIEW 5: THE BASIC STAFF DASHBOARD (Fallback)
// ==========================================
function StaffDashboard({ profile }: { profile: any }) {
  return (
    <div className="min-h-screen bg-green-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Staff Portal</h1>
          <SignOutButton />
        </div>
        <div className="bg-white p-6 rounded-xl border">You have basic staff access.</div>
      </div>
    </div>
  );
}

// Helper Component for Sign Out
function SignOutButton() {
  return (
    <form action={async () => {
      'use server';
      const supabase = await createClient();
      await supabase.auth.signOut();
      redirect('/login');
    }}>
      <button className="text-sm text-red-600 hover:bg-red-50 border border-red-200 px-4 py-2 rounded-lg transition">
        Sign Out
      </button>
    </form>
  );
}