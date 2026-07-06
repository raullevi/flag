import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';

export default function MentorDashboard({ user }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const getLastFriday = (date = new Date()) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = (day + 2) % 7; 
    d.setDate(d.getDate() - diff);
    d.setHours(0, 0, 0, 0);
    return d;
  };

  const isStudentUpdatedThisWeek = (student) => {
    if (!student.lastProfileUpdate) return false;
    const lastUpdate = new Date(student.lastProfileUpdate);
    const lastFriday = getLastFriday();
    return lastUpdate >= lastFriday;
  };

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const querySnapshot = await getDocs(collection(db, 'students'));
      const studentsList = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setStudents(studentsList);
    } catch (error) {
      console.error("Error fetching students:", error);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const handleUpdateAttendance = async (studentId, slot, newValue) => {
    try {
      const studentRef = doc(db, 'students', studentId);
      await updateDoc(studentRef, {
        [slot]: Number(newValue)
      });
      setStudents(students.map(s => s.id === studentId ? { ...s, [slot]: Number(newValue) } : s));
    } catch (e) {
      console.error("Error updating attendance:", e);
      alert("Failed to update attendance.");
    }
  };

  const handleGpAction = async (studentId, status) => {
    try {
      const studentRef = doc(db, 'students', studentId);
      await updateDoc(studentRef, { gpStatus: status });
      setStudents(students.map(s => s.id === studentId ? { ...s, gpStatus: status } : s));
      setSelectedStudent(prev => prev && prev.id === studentId ? { ...prev, gpStatus: status } : prev);
    } catch (error) {
      console.error(error);
      alert('Failed to update GP status.');
    }
  };

  const calculateOverallFlag = (student) => {
    const atts = [
      student.attendance1 !== undefined ? Number(student.attendance1) : (Number(student.attendanceC) || 0),
      student.attendance2 !== undefined ? Number(student.attendance2) : 0,
      student.attendance3 !== undefined ? Number(student.attendance3) : 0,
      student.attendance4 !== undefined ? Number(student.attendance4) : 0
    ];
    const minAtt = Math.min(...atts);
    if (minAtt >= 10) return { label: 'Green Flag', color: 'bg-green-100 text-green-800 border-green-200' };
    if (minAtt >= 5) return { label: 'Yellow Flag', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' };
    return { label: 'Red Flag', color: 'bg-red-100 text-red-800 border-red-200' };
  };

  const redFlags = students.filter(s => calculateOverallFlag(s).label === 'Red Flag').length;
  const pendingGPs = students.filter(s => s.gpStatus === 'Pending Review').length;

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6">
      <h2 className="text-2xl font-bold mb-6 text-gray-900">Admin / Mentor Dashboard</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100 shadow-sm relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-blue-100 rounded-full opacity-50"></div>
          <h3 className="text-blue-800 text-sm font-bold uppercase tracking-wider mb-2 relative z-10">Total Students</h3>
          <p className="text-4xl font-black text-blue-900 relative z-10">{students.length}</p>
        </div>
        <div className="bg-yellow-50 p-6 rounded-2xl border border-yellow-100 shadow-sm relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-yellow-100 rounded-full opacity-50"></div>
          <h3 className="text-yellow-800 text-sm font-bold uppercase tracking-wider mb-2 relative z-10">Pending GP Approvals</h3>
          <p className="text-4xl font-black text-yellow-900 relative z-10">{pendingGPs}</p>
        </div>
        <div className="bg-red-50 p-6 rounded-2xl border border-red-100 shadow-sm relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-red-100 rounded-full opacity-50"></div>
          <h3 className="text-red-800 text-sm font-bold uppercase tracking-wider mb-2 relative z-10">Flagged Students</h3>
          <p className="text-4xl font-black text-red-900 relative z-10">{redFlags}</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white z-10 relative">
          <h3 className="text-lg font-bold text-gray-800">Student Directory & Attendance</h3>
          <button onClick={fetchStudents} className="bg-gray-900 hover:bg-black text-white text-sm font-semibold py-2 px-4 rounded-xl transition-all shadow-md active:scale-95">
            Refresh Data
          </button>
        </div>
        
        {loading ? (
          <div className="p-16 text-center text-gray-500 font-bold tracking-wide uppercase text-sm animate-pulse">Loading students from database...</div>
        ) : students.length === 0 ? (
          <div className="p-16 text-center">
            <p className="text-gray-500 text-lg font-medium mb-2">No students found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto pb-4">
            <table className="w-full text-left min-w-[800px]">
              <thead className="bg-gray-50/80 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Student Name & ID</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Status Flag</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Weekly Update</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">GP Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider w-56">Course Attendances</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {students.map((student) => {
                  const flag = calculateOverallFlag(student);
                  const isSelected = selectedStudent?.id === student.id;
                  
                  return (
                    <React.Fragment key={student.id}>
                      <tr className={`transition-colors ${isSelected ? 'bg-blue-50/30' : 'hover:bg-gray-50'}`}>
                        <td className="px-6 py-4">
                          <div className="font-bold text-gray-900">{student.name || 'Unnamed Student'}</div>
                          <div className="text-xs text-gray-500 font-medium mt-1">{student.registerNo || 'No Registration ID'}</div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest border ${flag.color}`}>
                            {flag.label}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          {isStudentUpdatedThisWeek(student) ? (
                            <span 
                              className="px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-green-50 text-green-700 border border-green-200 cursor-help"
                              title={`Last updated: ${new Date(student.lastProfileUpdate).toLocaleString()}`}
                            >
                              ✅ Up-to-date
                            </span>
                          ) : (
                            <span 
                              className="px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200 cursor-help"
                              title={student.lastProfileUpdate ? `Last updated: ${new Date(student.lastProfileUpdate).toLocaleString()}` : 'Never updated'}
                            >
                              ⚠️ Pending
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border ${student.gpStatus === 'Approved' ? 'bg-green-100 text-green-700 border-green-200' : student.gpStatus === 'Rejected' ? 'bg-red-100 text-red-700 border-red-200' : student.gpStatus === 'Pending Review' ? 'bg-orange-100 text-orange-700 border-orange-200' : 'bg-gray-100 text-gray-500 border-gray-200'}`}>
                             {student.gpStatus || 'Not Submitted'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="grid grid-cols-2 gap-2 w-52 bg-gray-50 p-2 rounded-xl border border-gray-100">
                            {[1, 2, 3, 4].map(num => {
                              const courseName = student[`course${num}`] || (num === 1 ? student.slotC : '');
                              const currentVal = student[`attendance${num}`] !== undefined ? student[`attendance${num}`] : (num === 1 ? student.attendanceC : 0);
                              return (
                                <div key={num} className="flex flex-col gap-0.5 min-w-0">
                                  <span className="text-[9px] font-extrabold text-gray-400 uppercase truncate" title={courseName || `Course ${num}`}>
                                    {courseName || `C${num}`}
                                  </span>
                                  <input 
                                    type="number" 
                                    className="w-full p-1 bg-white border border-gray-300 rounded-lg text-xs text-center font-bold text-blue-600 focus:ring-2 focus:ring-blue-500 outline-none transition-all" 
                                    defaultValue={currentVal || 0}
                                    onBlur={(e) => handleUpdateAttendance(student.id, `attendance${num}`, e.target.value)}
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button 
                            onClick={() => setSelectedStudent(isSelected ? null : student)}
                            className={`text-sm font-bold px-4 py-2 rounded-xl transition-colors ${isSelected ? 'bg-gray-900 text-white hover:bg-black' : 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-100'}`}
                          >
                            {isSelected ? 'Close' : 'View Profile'}
                          </button>
                        </td>
                      </tr>
                      {isSelected && (
                        <tr>
                          <td colSpan="6" className="p-0 border-0">
                            <div className="bg-gray-50/80 p-6 border-b border-gray-200 inset-shadow-sm">
                              <div className="flex flex-col md:flex-row gap-6">
                                {/* Academic Details */}
                                <div className="flex-1 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                                  <h4 className="text-sm font-bold text-gray-900 mb-4 border-b pb-2">Academic Profile</h4>
                                  <div className="grid grid-cols-2 gap-4">
                                      <div>
                                        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1.5">Email</p>
                                        <p className="text-sm font-medium text-gray-900 break-all">{student.email}</p>
                                      </div>
                                      <div>
                                        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1.5">Contact Numbers</p>
                                        <p className="text-sm font-medium text-gray-900 mb-1"><span className="text-gray-400 mr-2 text-xs">S:</span> {student.studentContact || '-'}</p>
                                        <p className="text-sm font-medium text-gray-900"><span className="text-gray-400 mr-2 text-xs">P:</span> {student.parentContact || '-'}</p>
                                      </div>
                                      <div className="col-span-2 mt-2 border-t pt-2">
                                        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1.5">Signed Letter Stack (Newest First)</p>
                                        {student.signedLetters && student.signedLetters.length > 0 ? (
                                          <div className="flex flex-wrap gap-2 mt-1">
                                            {student.signedLetters.map((letter, idx) => (
                                              <a 
                                                key={idx} 
                                                href={letter.url.startsWith('http') ? letter.url : `https://${letter.url}`} 
                                                target="_blank" 
                                                rel="noreferrer" 
                                                className="bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex flex-col items-start gap-0.5"
                                                title={`Submitted: ${new Date(letter.submittedAt).toLocaleString()}`}
                                              >
                                                <span className="truncate max-w-[160px]" title={letter.name}>📄 {letter.name || `Link #${student.signedLetters.length - idx}`} ↗</span>
                                                <span className="text-[8px] text-gray-400 font-medium">{new Date(letter.submittedAt).toLocaleDateString()}</span>
                                              </a>
                                            ))}
                                          </div>
                                        ) : student.signedLetterUrl ? (
                                          <a 
                                            href={student.signedLetterUrl.startsWith('http') ? student.signedLetterUrl : `https://${student.signedLetterUrl}`} 
                                            target="_blank" 
                                            rel="noreferrer" 
                                            className="bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 px-3 py-1.5 rounded-xl text-xs font-bold transition-all inline-block mt-1"
                                          >
                                            📄 View Single Letter ↗
                                          </a>
                                        ) : (
                                          <span className="text-red-500 text-xs font-bold block mt-1">❌ Missing submissions</span>
                                        )}
                                      </div>
                                      <div>
                                        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1.5">Last Profile Update</p>
                                        <p className="text-xs font-semibold text-gray-700">
                                          {student.lastProfileUpdate ? (
                                            `📅 ${new Date(student.lastProfileUpdate).toLocaleString()}`
                                          ) : (
                                            '❌ Never Updated'
                                          )}
                                        </p>
                                      </div>
                                      <div className="col-span-2 mt-2 border-t pt-2">
                                        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-2">Registered Courses & Attendance</p>
                                        <div className="grid grid-cols-2 gap-3 bg-gray-50 p-3 rounded-xl border border-gray-200/60">
                                          {[1, 2, 3, 4].map(num => {
                                            const courseName = student[`course${num}`] || (num === 1 ? student.slotC : '');
                                            const att = student[`attendance${num}`] !== undefined ? student[`attendance${num}`] : (num === 1 ? student.attendanceC : 0);
                                            return (
                                              <div key={num} className="bg-white p-2 rounded-lg border border-gray-150 flex justify-between items-center min-w-0">
                                                <div className="truncate pr-1">
                                                  <p className="text-[8px] font-bold text-gray-400 uppercase">Course {num}</p>
                                                  <p className="text-xs font-bold text-gray-700 truncate" title={courseName || 'Not Set'}>
                                                    {courseName || 'Not Set'}
                                                  </p>
                                                </div>
                                                <span className="text-xs font-black text-blue-600 bg-blue-50 px-2 py-1 rounded shrink-0">
                                                  {att}
                                                </span>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    </div>
                                </div>

                                {/* GP Review Box */}
                                <div className="flex-1 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                                  <h4 className="text-sm font-bold text-gray-900 mb-4 border-b pb-2">Weekly GP Review</h4>
                                  {student.gpScreenshotUrl ? (
                                    <div className="space-y-4">
                                      <div>
                                        <p className="text-xs text-gray-500 mb-1">Submitted on: <span className="font-bold text-gray-900">{student.gpSubmittedOn}</span></p>
                                        <a href={student.gpScreenshotUrl} target="_blank" rel="noreferrer" className="text-blue-600 font-bold flex items-center gap-2 hover:underline bg-blue-50 px-3 py-2 rounded-lg w-max">
                                          🖼️ View GP Screenshot ↗
                                        </a>
                                      </div>
                                      <div className="pt-2">
                                        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-2">Admin Approval Action</p>
                                        <div className="flex items-center gap-3">
                                          <button 
                                            onClick={() => handleGpAction(student.id, 'Approved')} 
                                            disabled={student.gpStatus === 'Approved'}
                                            className="bg-green-600 text-white font-bold py-2 px-4 rounded-xl shadow-sm hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                          >
                                            {student.gpStatus === 'Approved' ? '✅ Approved' : 'Approve GP'}
                                          </button>
                                          <button 
                                            onClick={() => handleGpAction(student.id, 'Rejected')} 
                                            disabled={student.gpStatus === 'Rejected'}
                                            className="bg-red-100 text-red-700 font-bold py-2 px-4 rounded-xl shadow-sm hover:bg-red-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                          >
                                            {student.gpStatus === 'Rejected' ? '❌ Rejected' : 'Reject GP'}
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="h-full flex flex-col justify-center items-center text-center pb-6">
                                      <p className="text-gray-400 font-medium mb-1">No GP Screenshot Uploaded</p>
                                      <p className="text-xs text-gray-400">Student must submit the Google Form and upload the screenshot.</p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
