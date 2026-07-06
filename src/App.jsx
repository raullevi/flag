import { useState, useEffect } from 'react'
import { auth, loginWithGoogle, logout, db } from './firebase'
import { onAuthStateChanged } from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import StudentDashboard from './components/StudentDashboard'
import MentorDashboard from './components/MentorDashboard'

function App() {
  const [user, setUser] = useState(null)
  const [role, setRole] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        
        // Frontend Domain Restriction (Fallback for free tier)
        const isSuperAdmin = currentUser.email === 'rakulrakul376@gmail.com';
        if (!isSuperAdmin && currentUser.email && !currentUser.email.endsWith('@saveetha.com')) {
          alert("Unauthorized email. Only @saveetha.com accounts are permitted.");
          await logout();
          setUser(null);
          setLoading(false);
          return;
        }

        setUser(currentUser)
        
        // Check if user document exists in Firestore, if not create it
        const userRef = doc(db, 'users', currentUser.uid)
        try {
          const userSnap = await getDoc(userRef)
          let userRole = 'student' // default
          
          if (!userSnap.exists()) {
            // Give admin to the creator
            userRole = currentUser.email === 'rakulrakul376@gmail.com' ? 'admin' : 'student'
            await setDoc(userRef, {
              name: currentUser.displayName,
              email: currentUser.email,
              role: userRole,
              status: userRole === 'admin' ? 'active' : 'pending',
              createdAt: new Date().toISOString()
            })
            setRole(userRole)
          } else {
            userRole = userSnap.data().role || 'student'
            setRole(userRole)
          }

          // Ensure student document exists in the 'students' collection if user is a student
          if (userRole === 'student') {
            const studentRef = doc(db, 'students', currentUser.uid)
            const studentSnap = await getDoc(studentRef)
            if (!studentSnap.exists()) {
              await setDoc(studentRef, {
                name: currentUser.displayName,
                email: currentUser.email,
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
                gpStatus: '',
                createdAt: new Date().toISOString()
              })
            }
          }
        } catch (e) {
          console.error("Error fetching user role", e)
          setRole(currentUser.email === 'rakulrakul376@gmail.com' ? 'admin' : 'student')
        }
      } else {
        setUser(null)
        setRole(null)
      }
      setLoading(false)
    })
    return () => unsubscribe()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <img src="/logo.png" alt="FLAG Logo" className="h-32 object-contain animate-pulse drop-shadow-md" />
          <p className="text-gray-500 font-medium animate-pulse">Loading FLAG Portal...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center border border-gray-100">
          <img src="/logo.png" alt="FLAG Logo" className="h-40 object-contain mx-auto mb-8 drop-shadow-md" />
          <p className="text-gray-500 mb-10 font-medium mt-2">Faculty-Led Academic Gateway</p>
          <button onClick={loginWithGoogle} className="w-full flex items-center justify-center gap-3 bg-white border border-gray-300 hover:bg-gray-50 text-gray-800 font-semibold py-3.5 px-4 rounded-xl shadow-sm transition-all active:scale-[0.98]">
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
            Sign in with Google
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50/50">
      <nav className="bg-white border-b border-gray-200/80 px-6 py-4 flex justify-between items-center sticky top-0 z-50 backdrop-blur-sm bg-white/90">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="FLAG Logo" className="h-16 object-contain" />
          <span className="ml-2 px-2.5 py-1 bg-gray-100 text-gray-600 text-[10px] font-bold rounded-md uppercase tracking-widest border border-gray-200">
            {role || '...'}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm font-semibold text-gray-700 hidden md:block">{user.displayName}</span>
          {user.photoURL && <img src={user.photoURL} alt="Profile" className="w-9 h-9 rounded-full ring-2 ring-gray-100" />}
          <button onClick={logout} className="text-sm font-bold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 border border-red-100 px-4 py-2 rounded-xl transition-all">
            Sign Out
          </button>
        </div>
      </nav>

      <main className="py-8">
        {(role === 'mentor' || role === 'admin') ? (
          <MentorDashboard user={user} />
        ) : (
          <StudentDashboard user={user} />
        )}
      </main>
    </div>
  )
}

export default App
