import React, { useState, useEffect, useRef } from 'react';
import { db } from '../firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export default function StudentDashboard({ user }) {
  const [profile, setProfile] = useState({
    registerNo: '',
    studentContact: '',
    parentContact: '',
    previousSubject: '',
    previousGrade: '',
    slotC: '',
    course1: '',
    attendance1: 0,
    course2: '',
    attendance2: 0,
    course3: '',
    attendance3: 0,
    course4: '',
    attendance4: 0,
    lastProfileUpdate: '',
    completedCourses: 0,
    additionalCourse: '',
    attendanceC: 0,
    gpSubmittedOn: '',
    signedLetterUrl: '',
    signedLetters: [],
    gpScreenshotUrl: '',
    gpStatus: ''
  });
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [gpLinkInput, setGpLinkInput] = useState('');
  const [letterLinkInput, setLetterLinkInput] = useState('');
  const [letterNameInput, setLetterNameInput] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const docRef = doc(db, 'students', user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          const legacyLetters = data.signedLetters || (data.signedLetterUrl ? [{ url: data.signedLetterUrl, submittedAt: data.createdAt || new Date().toISOString() }] : []);
          // Fallback logic for backward compatibility
          const mappedData = {
            ...data,
            course1: data.course1 || data.slotC || '',
            attendance1: data.attendance1 !== undefined ? Number(data.attendance1) : (Number(data.attendanceC) || 0),
            course2: data.course2 || '',
            attendance2: data.attendance2 !== undefined ? Number(data.attendance2) : 0,
            course3: data.course3 || '',
            attendance3: data.attendance3 !== undefined ? Number(data.attendance3) : 0,
            course4: data.course4 || '',
            attendance4: data.attendance4 !== undefined ? Number(data.attendance4) : 0,
            lastProfileUpdate: data.lastProfileUpdate || '',
            signedLetters: legacyLetters
          };
          setProfile(prev => ({ ...prev, ...mappedData }));
        }
      } catch (error) {
        console.error("Error fetching profile", error);
      }
      setLoading(false);
    };
    fetchProfile();
  }, [user.uid]);

  const getLastFriday = (date = new Date()) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = (day + 2) % 7; 
    d.setDate(d.getDate() - diff);
    d.setHours(0, 0, 0, 0);
    return d;
  };

  const isProfileUpdatedThisWeek = () => {
    if (!profile.lastProfileUpdate) return false;
    const lastUpdate = new Date(profile.lastProfileUpdate);
    const lastFriday = getLastFriday();
    return lastUpdate >= lastFriday;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setProfile(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    const nowStr = new Date().toISOString();
    try {
      const docRef = doc(db, 'students', user.uid);
      const updateData = {
        name: user.displayName,
        email: user.email,
        registerNo: profile.registerNo,
        studentContact: profile.studentContact,
        parentContact: profile.parentContact,
        previousSubject: profile.previousSubject,
        previousGrade: profile.previousGrade,
        course1: profile.course1,
        attendance1: Number(profile.attendance1) || 0,
        course2: profile.course2,
        attendance2: Number(profile.attendance2) || 0,
        course3: profile.course3,
        attendance3: Number(profile.attendance3) || 0,
        course4: profile.course4,
        attendance4: Number(profile.attendance4) || 0,
        lastProfileUpdate: nowStr,
        completedCourses: Number(profile.completedCourses),
        additionalCourse: profile.additionalCourse,
        slotC: profile.course1 || '',
        attendanceC: Number(profile.attendance1) || 0
      };
      await setDoc(docRef, updateData, { merge: true });
      setProfile(prev => ({ ...prev, ...updateData }));
      setMessage('🎉 Profile successfully updated!');
    } catch (error) {
      console.error(error);
      setMessage('Failed to save profile. Check your connection.');
    }
    setSaving(false);
  };

  const handleGpUpload = async () => {
    if (!gpLinkInput.trim()) {
      setMessage('❌ Please paste a valid link to your screenshot.');
      return;
    }
    
    setMessage('Saving GP Link...');
    try {
      const url = gpLinkInput;
      const today = new Date().toISOString().split('T')[0];
      const docRef = doc(db, 'students', user.uid);
      await setDoc(docRef, { 
        gpScreenshotUrl: url, 
        gpStatus: 'Pending Review',
        gpSubmittedOn: today 
      }, { merge: true });
      
      setProfile(prev => ({ ...prev, gpScreenshotUrl: url, gpStatus: 'Pending Review', gpSubmittedOn: today }));
      setGpLinkInput('');
      setMessage('🎉 GP Screenshot Link submitted! Waiting for Mentor approval.');
    } catch (error) {
      console.error(error);
      setMessage('Failed to submit link. Check your connection.');
    }
  };

  const handleLetterUpload = async () => {
    if (!letterLinkInput.trim()) {
      setMessage('❌ Please paste a valid link to your signed letter.');
      return;
    }
    
    setMessage('Saving Letter Link...');
    try {
      const url = letterLinkInput;
      const today = new Date().toISOString();
      const currentLetters = profile.signedLetters || [];
      const letterName = letterNameInput.trim() || `Letter #${currentLetters.length + 1}`;
      const newLetter = { url, name: letterName, submittedAt: today };
      const updatedLetters = [newLetter, ...currentLetters]; // newest first (stack behavior)
      
      const docRef = doc(db, 'students', user.uid);
      await setDoc(docRef, { 
        signedLetterUrl: url, 
        signedLetters: updatedLetters 
      }, { merge: true });
      
      setProfile(prev => ({ 
        ...prev, 
        signedLetterUrl: url, 
        signedLetters: updatedLetters 
      }));
      setLetterLinkInput('');
      setLetterNameInput('');
      setMessage('🎉 Signed Letter Link successfully saved!');
    } catch (error) {
      console.error(error);
      setMessage('Failed to save letter link. Check your connection.');
    }
  };

  if (loading) return (
    <div className="max-w-4xl mx-auto p-6 flex justify-center py-20">
      <div className="animate-pulse text-gray-500 font-semibold">Loading your profile...</div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">Student Dashboard</h2>
      
      {/* Weekly Friday Profile Update Banner */}
      {isProfileUpdatedThisWeek() ? (
        <div className="p-4 bg-green-50 text-green-800 border border-green-200 rounded-2xl flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <span className="text-xl">✅</span>
            <div>
              <p className="font-bold text-sm">Weekly Profile Update Completed</p>
              <p className="text-xs text-green-700 mt-0.5">Your profile is up-to-date for this week. (Last updated: {new Date(profile.lastProfileUpdate).toLocaleString()})</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-5 bg-amber-50 text-amber-800 border border-amber-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm animate-pulse">
          <div className="flex items-start gap-3">
            <span className="text-2xl mt-0.5">⚠️</span>
            <div>
              <p className="font-extrabold text-sm text-amber-900">Weekly Profile Update Required</p>
              <p className="text-xs text-amber-700 mt-1 leading-relaxed">
                Students are required to review and update their profile every Friday. Please verify your details below and click <strong>"Save Profile Data"</strong> to complete your update for this week.
              </p>
            </div>
          </div>
        </div>
      )}
      
      {/* Course Attendances & Signed Letter Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Course Attendances (Grid of 4) */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4 border-b pb-2">Course Attendances</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map(num => {
              const courseName = profile[`course${num}`];
              const att = Number(profile[`attendance${num}`]) || 0;
              
              return (
                <div key={num} className="p-4 bg-gray-50/50 rounded-xl border border-gray-200/60 flex justify-between items-center">
                  <div className="space-y-1 truncate pr-2">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Course {num}</p>
                    <p className="text-sm font-bold text-gray-700 truncate" title={courseName || 'Not Set'}>
                      {courseName || 'Not Set'}
                    </p>
                  </div>
                  <div className="text-2xl font-black text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg shrink-0">
                    {att}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Letter Status Card */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col justify-start space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-lg">✉️</span>
              <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Signed Letter Submissions</h3>
            </div>
            <p className="text-[10px] text-gray-400 leading-normal">Submit a new Google Drive link for your signed letter anytime.</p>
          </div>
          
          <div className="space-y-2">
            <input 
              type="text" 
              value={letterNameInput} 
              onChange={(e) => setLetterNameInput(e.target.value)} 
              placeholder="Letter Label (e.g. Medical Certificate)" 
              className="w-full text-xs p-2.5 border border-gray-300 rounded-xl outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all font-semibold"
            />
            <div className="flex gap-2">
              <input 
                type="url" 
                value={letterLinkInput} 
                onChange={(e) => setLetterLinkInput(e.target.value)} 
                placeholder="Paste Google Drive Link..." 
                className="flex-1 text-xs p-2.5 border border-gray-300 rounded-xl outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all"
              />
              <button 
                onClick={handleLetterUpload} 
                className="bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white px-4 rounded-xl text-xs font-bold transition-all shadow-sm shadow-indigo-100 shrink-0"
              >
                Submit
              </button>
            </div>
          </div>

          <div className="border-t border-gray-100 pt-3 max-h-48 overflow-y-auto space-y-2">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider mb-2">Submission Stack (Newest First)</p>
            {profile.signedLetters && profile.signedLetters.length > 0 ? (
              profile.signedLetters.map((letter, idx) => (
                <div key={idx} className="flex flex-col p-2.5 bg-gray-50/50 rounded-xl border border-gray-100 text-xs hover:bg-indigo-50/30 hover:border-indigo-100 transition-all group">
                  <a 
                    href={letter.url.startsWith('http') ? letter.url : `https://${letter.url}`} 
                    target="_blank" 
                    rel="noreferrer" 
                    className="text-indigo-600 font-bold hover:text-indigo-800 flex items-center gap-1.5 truncate group-hover:underline"
                  >
                    <span>📄 {letter.name || `Link #${profile.signedLetters.length - idx}`}</span>
                    <span className="text-[10px] text-gray-400 group-hover:text-indigo-400 transition-colors">↗</span>
                  </a>
                  <span className="text-[9px] text-gray-400 mt-1">Submitted: {new Date(letter.submittedAt).toLocaleString()}</span>
                </div>
              ))
            ) : (
              <p className="text-xs text-red-500 font-medium">❌ No letters submitted yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Weekly GP Workflow */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 hover:border-indigo-200 transition-colors">
        <h3 className="text-lg font-semibold mb-4 text-gray-800">Weekly Guided Project (GP) Workflow</h3>
        <div className="space-y-4">
          <div className="p-4 bg-yellow-50 rounded-xl border border-yellow-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <p className="font-bold text-yellow-800 text-sm">Step 1: Submit Google Form</p>
              <p className="text-xs text-yellow-700 mt-1">Fill out your weekly Guided Project report here.</p>
            </div>
            <a href="https://forms.gle/y6W99Dh1aVtcMa6E7" target="_blank" rel="noreferrer" className="whitespace-nowrap bg-white text-yellow-700 border border-yellow-200 font-bold py-2.5 px-6 rounded-xl shadow-sm hover:bg-yellow-100 transition-colors text-sm">
              Open Form ↗
            </a>
          </div>

          <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <p className="font-bold text-blue-800 text-sm">Step 2: Submit Screenshot Link</p>
              <p className="text-xs text-blue-700 mt-1">Upload your screenshot to Google Drive and paste the link here.</p>
            </div>
            <div className="flex w-full sm:w-auto gap-2">
              <input 
                type="url" 
                value={gpLinkInput} 
                onChange={(e) => setGpLinkInput(e.target.value)} 
                placeholder="Paste Drive Link..." 
                className="w-full sm:w-48 text-sm p-2.5 border border-blue-200 rounded-lg outline-none focus:border-blue-500"
              />
              <button onClick={handleGpUpload} className="whitespace-nowrap bg-blue-600 text-white font-bold py-2.5 px-4 rounded-xl shadow-sm hover:bg-blue-700 transition-colors text-sm active:scale-95">
                Submit Link
              </button>
            </div>
          </div>
          
          {profile.gpScreenshotUrl && (
             <div className="flex items-center gap-3 mt-4 text-sm font-semibold border-t border-gray-100 pt-4">
               GP Status: 
               <span className={`px-2.5 py-1 rounded-md text-xs font-black uppercase tracking-wider border ${profile.gpStatus === 'Approved' ? 'bg-green-100 text-green-700 border-green-200' : profile.gpStatus === 'Rejected' ? 'bg-red-100 text-red-700 border-red-200' : 'bg-orange-100 text-orange-700 border-orange-200'}`}>
                 {profile.gpStatus || 'Pending Review'}
               </span>
               <a href={profile.gpScreenshotUrl.startsWith('http') ? profile.gpScreenshotUrl : `https://${profile.gpScreenshotUrl}`} target="_blank" rel="noreferrer" className="text-blue-600 hover:text-blue-800 hover:underline">View Screenshot Link</a>
             </div>
          )}
        </div>
      </div>

      {/* Profile Form */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-200">
        <div className="mb-8">
          <h3 className="text-xl font-bold text-gray-900">Academic Profile</h3>
          <p className="text-sm text-gray-500 mt-1">Please fill out all the details requested by your mentor.</p>
        </div>
        
        {message && (
          <div className={`p-4 mb-6 rounded-xl text-sm font-semibold border ${message.includes('Failed') || message.includes('❌') ? 'bg-red-50 text-red-700 border-red-100' : 'bg-green-50 text-green-700 border-green-100'}`}>
            {message}
          </div>
        )}

        <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6 p-5 bg-gray-50/50 rounded-2xl border border-gray-100">
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase tracking-wide mb-2">Student Name</label>
              <input type="text" disabled value={user.displayName || ''} className="w-full p-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-500 font-medium" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase tracking-wide mb-2">Register No</label>
              <input type="text" name="registerNo" value={profile.registerNo} onChange={handleChange} className="w-full p-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all" placeholder="e.g. COL12345" required />
            </div>
          </div>

          <div className="p-5 bg-blue-50/30 rounded-2xl border border-blue-50">
            <label className="block text-xs font-bold text-gray-600 uppercase tracking-wide mb-2">Student Contact</label>
            <input type="tel" name="studentContact" value={profile.studentContact} onChange={handleChange} className="w-full p-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all" placeholder="+1..." required />
          </div>
          <div className="p-5 bg-blue-50/30 rounded-2xl border border-blue-50">
            <label className="block text-xs font-bold text-gray-600 uppercase tracking-wide mb-2">Parent Contact</label>
            <input type="tel" name="parentContact" value={profile.parentContact} onChange={handleChange} className="w-full p-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all" placeholder="+1..." required />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 uppercase tracking-wide mb-2">Previous Subject</label>
            <input type="text" name="previousSubject" value={profile.previousSubject} onChange={handleChange} className="w-full p-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all" placeholder="e.g. Mathematics" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 uppercase tracking-wide mb-2">Previous Grade</label>
            <input type="text" name="previousGrade" value={profile.previousGrade} onChange={handleChange} className="w-full p-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all" placeholder="e.g. A+" />
          </div>

          <div className="md:col-span-2 bg-gray-50/50 p-5 rounded-2xl border border-gray-100 space-y-4">
            <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wide border-b pb-2">Academic Courses & Attendance</h4>
            <div className="space-y-4">
              {[1, 2, 3, 4].map(num => (
                <div key={num} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end bg-white p-4 rounded-xl border border-gray-200/60 shadow-sm">
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1.5">Course {num} Name</label>
                    <input 
                      type="text" 
                      name={`course${num}`} 
                      value={profile[`course${num}`] || ''} 
                      onChange={handleChange} 
                      className="w-full p-2.5 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-semibold" 
                      placeholder={`e.g. Course ${num} Code/Title`} 
                      required 
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1.5">Attendance</label>
                    <input 
                      type="number" 
                      name={`attendance${num}`} 
                      value={profile[`attendance${num}`] !== undefined ? profile[`attendance${num}`] : ''} 
                      onChange={handleChange} 
                      className="w-full p-2.5 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-bold text-blue-600" 
                      placeholder="0" 
                      min="0"
                      required 
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 uppercase tracking-wide mb-2">Courses Completed</label>
            <input type="number" name="completedCourses" value={profile.completedCourses} onChange={handleChange} className="w-full p-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all" min="0" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 uppercase tracking-wide mb-2">Additional Course</label>
            <input type="text" name="additionalCourse" value={profile.additionalCourse} onChange={handleChange} className="w-full p-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all" placeholder="Any extra course" />
          </div>

          <div className="md:col-span-2 pt-6 border-t border-gray-100 flex flex-col sm:flex-row justify-end gap-4 mt-2">
            <button type="submit" disabled={saving} className="bg-gray-900 hover:bg-black text-white font-bold py-3.5 px-8 rounded-xl shadow-md transition-all active:scale-[0.98] disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Profile Data'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
