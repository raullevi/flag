const { beforeUserCreated } = require("firebase-functions/v2/identity");
const { HttpsError } = require("firebase-functions/v2/https");
const { onDocumentCreated, onDocumentUpdated } = require("firebase-functions/v2/firestore");
const admin = require("firebase-admin");

admin.initializeApp();
const db = admin.firestore();

exports.beforeusercreated = beforeUserCreated((event) => {
  const user = event.data;
  
  // Allow the creator's email specifically for admin testing
  const isSuperAdmin = user.email === 'rakulrakul376@gmail.com';
  
  if (!isSuperAdmin && user.email && !user.email.endsWith('@saveetha.com')) {
    throw new HttpsError(
      'invalid-argument', 
      'Unauthorized email domain. Only @saveetha.com emails are allowed.'
    );
  }
  
  const role = isSuperAdmin ? 'admin' : 'student';
  const status = isSuperAdmin ? 'active' : 'pending';
  
  return {
    customClaims: {
      role: role,
      status: status
    }
  };
});

exports.onjoinrequestcreate = onDocumentCreated("joinRequests/{requestId}", async (event) => {
  const snapshot = event.data;
  if (!snapshot) return;
  const requestData = snapshot.data();
  // Here we would send an email/notification to the mentor
  console.log("New join request for mentor:", requestData.mentorId);
});

exports.onjoinrequestupdate = onDocumentUpdated("joinRequests/{requestId}", async (event) => {
  const newValue = event.data.after.data();
  const previousValue = event.data.before.data();
  
  if (previousValue.status === 'Pending' && newValue.status === 'Approved') {
    // Mentor approved the request! Update the student's status.
    const studentId = newValue.studentId;
    
    // Set custom claim to active
    await admin.auth().setCustomUserClaims(studentId, {
      role: 'student',
      status: 'active'
    });
    
    // Update student doc
    await db.collection('users').doc(studentId).update({
      status: 'active',
      mentorId: newValue.mentorId
    });
  }
});
