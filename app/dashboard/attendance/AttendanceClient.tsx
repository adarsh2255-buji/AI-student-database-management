'use client';

import { useState, useEffect } from 'react';
import { getAttendanceRoster } from '@/app/actions/getAttendanceRoster';
import { saveAttendance } from '@/app/actions/saveAttendance';

type Batch = { id: string; name: string; batch_type: string };
type Student = { id: string; full_name: string; roll_number: string };
type AttendanceStatus = 'present' | 'absent' | 'late';

export default function AttendanceClient({ batches }: { batches: Batch[] }) {
  // Form State
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [session, setSession] = useState('');
  const [batchId, setBatchId] = useState('');
  
  // Data State
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<Record<string, AttendanceStatus>>({});
  
  // UI & UX State
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false); 
  const [isUpdateMode, setIsUpdateMode] = useState(false); // 👈 NEW: Tracks if we are editing an existing log
  const [showConfirmModal, setShowConfirmModal] = useState(false); // 👈 NEW: Controls the popup
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    async function fetchRosterAndAttendance() {
      if (!batchId || !session || !date) {
        setStudents([]);
        return;
      }

      setIsLoading(true);
      setMessage({ type: '', text: '' });

      const data = await getAttendanceRoster(batchId, date, session);

      if (data.error) {
        setMessage({ type: 'error', text: data.error });
        setIsLoading(false);
        return;
      }

      setStudents(data.students || []);

      const attendanceMap: Record<string, AttendanceStatus> = {};
      const existingRecords = data.existingRecords || [];
      
      // If there are existing records, we know this is an UPDATE, not a new save.
      setIsUpdateMode(existingRecords.length > 0);

      (data.students || []).forEach((student: Student) => {
        const existing = existingRecords.find((r: any) => r.student_id === student.id);
        attendanceMap[student.id] = existing ? (existing.status as AttendanceStatus) : 'present';
      });

      setAttendance(attendanceMap);
      setHasChanges(false);
      setIsLoading(false);
    }

    fetchRosterAndAttendance();
  }, [batchId, session, date]);

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setAttendance(prev => {
      if (prev[studentId] === status) return prev;
      setHasChanges(true); 
      return { ...prev, [studentId]: status };
    });
  };

  // 1. Opens the confirmation popup
  const handleSaveInitiate = () => {
    if (!hasChanges) return;
    setShowConfirmModal(true);
  };

  // 2. Actually saves the data to the database
  const confirmAndSave = async () => {
    setShowConfirmModal(false);
    setIsSaving(true);
    setMessage({ type: '', text: '' });

    const payload = {
      batchId,
      date,
      session,
      attendanceData: Object.entries(attendance).map(([studentId, status]) => ({
        studentId,
        status
      }))
    };

    const result = await saveAttendance(payload);

    if (result.error) {
      setMessage({ type: 'error', text: result.error });
    } else {
      setMessage({ type: 'success', text: 'Attendance saved successfully!' });
      setHasChanges(false); 
      setIsUpdateMode(true); // After saving, any future changes are now updates!
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    }
    setIsSaving(false);
  };

  // 🧮 Live Metrics calculations
  const totalStudents = students.length;
  const absentStudents = students.filter(s => attendance[s.id] === 'absent');
  const lateStudents = students.filter(s => attendance[s.id] === 'late');
  const totalPresent = totalStudents - absentStudents.length - lateStudents.length;

  return (
    <div className="bg-white p-6 md:p-8 rounded-xl shadow-sm border border-gray-200 relative">
      
      {/* 🛑 NEW: CONFIRMATION MODAL */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 overflow-hidden animate-in fade-in zoom-in duration-200">
            <h2 className="text-2xl font-black text-gray-900 mb-2">Review Attendance</h2>
            <p className="text-gray-500 text-sm mb-6 pb-4 border-b">Please verify the list of absent and late students before saving.</p>
            
            <div className="max-h-60 overflow-y-auto space-y-4 pr-2">
              {/* Absent List */}
              <div>
                <h3 className="text-sm font-bold text-red-600 flex items-center gap-2 mb-2">
                  <span className="w-2 h-2 rounded-full bg-red-600"></span> 
                  Absent ({absentStudents.length})
                </h3>
                {absentStudents.length > 0 ? (
                  <ul className="space-y-1">
                    {absentStudents.map(s => (
                      <li key={s.id} className="text-sm font-medium text-gray-800 bg-red-50 px-3 py-1.5 rounded-lg border border-red-100">{s.full_name}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-400 italic">No absentees marked.</p>
                )}
              </div>

              {/* Late List */}
              {lateStudents.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-yellow-600 flex items-center gap-2 mb-2 mt-4">
                    <span className="w-2 h-2 rounded-full bg-yellow-500"></span> 
                    Late ({lateStudents.length})
                  </h3>
                  <ul className="space-y-1">
                    {lateStudents.map(s => (
                      <li key={s.id} className="text-sm font-medium text-gray-800 bg-yellow-50 px-3 py-1.5 rounded-lg border border-yellow-100">{s.full_name}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-8 pt-4 border-t">
              <button 
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-3 text-sm font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition"
              >
                Go Back
              </button>
              <button 
                onClick={confirmAndSave}
                className="flex-1 py-3 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition shadow-sm"
              >
                Confirm & Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 1: THE CONTROLS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 bg-gray-50 p-6 rounded-xl border border-gray-100">
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Date</label>
          <input 
            type="date" 
            value={date} 
            onChange={(e) => setDate(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none" 
          />
        </div>
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Session</label>
          <select 
            value={session} 
            onChange={(e) => setSession(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="">-- Select Session --</option>
            <option value="Morning">Morning</option>
            <option value="Afternoon">Afternoon</option>
            <option value="Evening">Evening</option>
            <option value="Night">Night</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Select Batch</label>
          <select 
            value={batchId} 
            onChange={(e) => setBatchId(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="">-- Select Batch --</option>
            {batches.map(b => (
              <option key={b.id} value={b.id}>{b.name} ({b.batch_type})</option>
            ))}
          </select>
        </div>
      </div>

      {/* MESSAGES */}
      {message.text && (
        <div className={`mb-6 p-4 rounded-lg font-bold text-sm text-center border ${message.type === 'error' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-green-50 text-green-700 border-green-200'}`}>
          {message.text}
        </div>
      )}

      {/* SECTION 2: THE ROSTER */}
      {isLoading ? (
        <div className="text-center py-12 text-gray-500 animate-pulse">Loading student roster...</div>
      ) : students.length > 0 ? (
        <div className="space-y-6">
          
          {/* 📊 LIVE METRICS BANNER */}
          <div className="flex bg-gray-50 p-4 rounded-xl border border-gray-200 shadow-inner divide-x divide-gray-200">
            <div className="flex-1 text-center">
              <p className="text-2xl font-black text-gray-900">{totalStudents}</p>
              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-1">Total</p>
            </div>
            <div className="flex-1 text-center">
              <p className="text-2xl font-black text-green-600">{totalPresent}</p>
              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-1">Present</p>
            </div>
            <div className="flex-1 text-center">
              <p className="text-2xl font-black text-yellow-500">{lateStudents.length}</p>
              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-1">Late</p>
            </div>
            <div className="flex-1 text-center">
              <p className="text-2xl font-black text-red-500">{absentStudents.length}</p>
              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-1">Absent</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 mt-4">
            {students.map(student => (
              <div key={student.id} className="flex flex-col sm:flex-row justify-between sm:items-center p-4 rounded-lg border border-gray-100 hover:bg-gray-50 transition gap-4 bg-white">
                <div>
                  <p className="font-bold text-gray-900">{student.full_name}</p>
                  <p className="text-xs text-gray-500 font-mono">Roll: {student.roll_number || 'N/A'}</p>
                </div>
                
                {/* Segmented Control Buttons */}
                <div className="flex rounded-lg overflow-hidden border border-gray-200 w-full sm:w-auto">
                  <button 
                    onClick={() => handleStatusChange(student.id, 'present')}
                    className={`flex-1 sm:w-24 py-2 text-xs font-bold uppercase tracking-wider transition ${attendance[student.id] === 'present' ? 'bg-green-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
                  >
                    Present
                  </button>
                  <div className="w-px bg-gray-200"></div>
                  <button 
                    onClick={() => handleStatusChange(student.id, 'late')}
                    className={`flex-1 sm:w-24 py-2 text-xs font-bold uppercase tracking-wider transition ${attendance[student.id] === 'late' ? 'bg-yellow-400 text-gray-900' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
                  >
                    Late
                  </button>
                  <div className="w-px bg-gray-200"></div>
                  <button 
                    onClick={() => handleStatusChange(student.id, 'absent')}
                    className={`flex-1 sm:w-24 py-2 text-xs font-bold uppercase tracking-wider transition ${attendance[student.id] === 'absent' ? 'bg-red-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
                  >
                    Absent
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* 🛑 UPGRADED: Smart Action Button */}
          <button 
            onClick={handleSaveInitiate} 
            disabled={isSaving || !hasChanges}
            className={`w-full mt-8 font-bold py-4 rounded-xl transition text-lg shadow-sm flex items-center justify-center gap-2 ${
              !hasChanges 
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200' 
                : isUpdateMode 
                  ? 'bg-purple-600 text-white hover:bg-purple-700' // Purple color for Update!
                  : 'bg-blue-600 text-white hover:bg-blue-700'      // Blue color for first-time Save
            }`}
          >
            {isSaving ? (
              'Saving...'
            ) : !hasChanges ? (
              '✅ Attendance Up to Date'
            ) : isUpdateMode ? (
              '🔄 Update Attendance'
            ) : (
              '💾 Save Attendance'
            )}
          </button>
        </div>
      ) : (batchId && session && date) ? (
        <div className="text-center py-12 text-gray-500">No students found in this batch.</div>
      ) : (
        <div className="text-center py-12 text-gray-400 border-2 border-dashed border-gray-200 rounded-xl">
          Select a Date, Session, and Batch above to load the roster.
        </div>
      )}
    </div>
  );
}