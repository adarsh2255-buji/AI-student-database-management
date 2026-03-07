'use client';

import { useState } from 'react';
import { createBatch } from '@/app/actions/createBatch';

type Profile = { id: string; full_name: string; class_grade?: string; roll_number?: string };

// Notice we removed 'teachers' from the props!
export default function CreateBatchForm({ students }: { students: Profile[] }) {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);

  const filteredStudents = students.filter(student => student.class_grade === selectedClass);

  const toggleStudent = (studentId: string) => {
    setSelectedStudents(prev => 
      prev.includes(studentId) 
        ? prev.filter(id => id !== studentId) 
        : [...prev, studentId]                
    );
  };

  async function handleSubmit(formData: FormData) {
    setIsPending(true);
    setError(null);
    
    formData.append('studentIds', JSON.stringify(selectedStudents));

    const result = await createBatch(formData);
    if (result?.error) {
      setError(result.error);
      setIsPending(false);
    }
  }

  return (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-200">
      <h2 className="text-xl font-bold text-gray-900 mb-6 border-b pb-4">Create New Batch</h2>
      
      {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      <form action={handleSubmit} className="space-y-6">
        
        {/* NEW SIMPLIFIED TOP ROW */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Batch Name</label>
            <input 
              name="name" 
              type="text" 
              required 
              placeholder="e.g., Class X Boys" 
              className="w-full p-3 border border-gray-300 rounded-lg text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 outline-none" 
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Batch Type / Timing</label>
            <select 
              name="batchType" 
              required
              className="w-full p-3 border border-gray-300 rounded-lg text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="">-- Select Type --</option>
              <option value="Regular">Regular</option>
              <option value="Morning">Morning</option>
              <option value="Afternoon">Afternoon</option>
              <option value="Evening">Evening</option>
              <option value="Night">Night</option>
              <option value="Weekend">Weekend</option>
            </select>
          </div>
        </div>

        <hr className="border-gray-100 my-6" />

        {/* THE INTELLIGENT STUDENT SELECTOR (Remains unchanged) */}
        <div className="bg-blue-50/50 p-6 rounded-xl border border-blue-100">
          <div className="mb-4">
            <label className="block text-sm font-bold text-gray-900 mb-2">Select Class to Add Students</label>
            <select 
              value={selectedClass} 
              onChange={(e) => {
                setSelectedClass(e.target.value);
                setSelectedStudents([]); 
              }}
              className="w-full md:w-1/2 p-3 border border-gray-300 rounded-lg text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="">-- Choose a Class --</option>
              <option value="Class VIII">Class VIII</option>
              <option value="Class IX">Class IX</option>
              <option value="Class X">Class X</option>
              <option value="Class XI">Class XI</option>
              <option value="Class XII">Class XII</option>
            </select>
          </div>

          {selectedClass && (
            <div className="mt-4 bg-white p-4 rounded-lg border border-gray-200 shadow-inner max-h-64 overflow-y-auto">
              <h3 className="text-sm font-bold text-gray-700 mb-3 border-b pb-2">Available Students in {selectedClass}</h3>
              
              {filteredStudents.length === 0 ? (
                <p className="text-sm text-gray-500 italic">No approved students found in this class.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredStudents.map(student => (
                    <label key={student.id} className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded cursor-pointer border border-transparent hover:border-gray-200 transition">
                      <input 
                        type="checkbox" 
                        checked={selectedStudents.includes(student.id)}
                        onChange={() => toggleStudent(student.id)}
                        className="w-5 h-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                      />
                      <div>
                        <p className="text-sm font-bold text-gray-900">{student.full_name}</p>
                        <p className="text-xs text-gray-500 font-mono">{student.roll_number}</p>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <button type="submit" disabled={isPending} className="w-full bg-blue-600 text-white font-bold py-4 rounded-xl hover:bg-blue-700 transition disabled:bg-blue-300 text-lg shadow-sm">
          {isPending ? 'Creating Batch...' : `Create Batch with ${selectedStudents.length} Students`}
        </button>
      </form>
    </div>
  );
}