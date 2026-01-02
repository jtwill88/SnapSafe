// Firebase Service - Handles all Firebase operations
// Import Firebase modules
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { 
    getAuth, 
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    sendPasswordResetEmail,
    onAuthStateChanged 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { 
    getFirestore, 
    collection, 
    doc, 
    setDoc, 
    getDoc, 
    getDocs,
    updateDoc,
    query,
    where,
    orderBy,
    serverTimestamp,
    onSnapshot
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { 
    getStorage, 
    ref, 
    uploadBytes, 
    getDownloadURL 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js';

class FirebaseService {
    constructor() {
        this.app = null;
        this.auth = null;
        this.db = null;
        this.storage = null;
        this.currentUser = null;
    }

    // Initialize Firebase
    async initialize(config) {
        try {
            this.app = initializeApp(config);
            this.auth = getAuth(this.app);
            this.db = getFirestore(this.app);
            this.storage = getStorage(this.app);

            // Listen for auth state changes
            onAuthStateChanged(this.auth, (user) => {
                this.currentUser = user;
                console.log('Auth state changed:', user ? user.email : 'No user');
            });

            console.log('✅ Firebase initialized successfully');
            return true;
        } catch (error) {
            console.error('❌ Firebase initialization error:', error);
            return false;
        }
    }

    // ==================== AUTHENTICATION ====================

    async registerUser(email, password, userData) {
        try {
            const userCredential = await createUserWithEmailAndPassword(this.auth, email, password);
            const user = userCredential.user;

            // Create user document in Firestore
            await setDoc(doc(this.db, 'users', user.uid), {
                email: email,
                name: userData.name,
                role: userData.role,
                companyId: userData.companyId || 'default',
                employeeId: userData.employeeId || null,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp()
            });

            console.log('✅ User registered:', email);
            return { success: true, user: user };
        } catch (error) {
            console.error('❌ Registration error:', error);
            return { success: false, error: error.message };
        }
    }

    async loginUser(email, password) {
        try {
            const userCredential = await signInWithEmailAndPassword(this.auth, email, password);
            const user = userCredential.user;

            // Get user data from Firestore
            const userDoc = await getDoc(doc(this.db, 'users', user.uid));
            const userData = userDoc.data();

            console.log('✅ User logged in:', email);
            return { success: true, user: user, userData: userData };
        } catch (error) {
            console.error('❌ Login error:', error);
            return { success: false, error: error.message };
        }
    }

    async logoutUser() {
        try {
            await signOut(this.auth);
            console.log('✅ User logged out');
            return { success: true };
        } catch (error) {
            console.error('❌ Logout error:', error);
            return { success: false, error: error.message };
        }
    }

    async resetPassword(email) {
        try {
            await sendPasswordResetEmail(this.auth, email);
            console.log('✅ Password reset email sent');
            return { success: true };
        } catch (error) {
            console.error('❌ Password reset error:', error);
            throw error;
        }
    }

    getCurrentUser() {
        return this.currentUser;
    }

    // ==================== USER MANAGEMENT ====================

    async getUserData(userId) {
        try {
            const userDoc = await getDoc(doc(this.db, 'users', userId));
            if (userDoc.exists()) {
                return { success: true, data: userDoc.data() };
            } else {
                return { success: false, error: 'User not found' };
            }
        } catch (error) {
            console.error('❌ Get user error:', error);
            return { success: false, error: error.message };
        }
    }

    async updateUserData(userId, data) {
        try {
            await updateDoc(doc(this.db, 'users', userId), {
                ...data,
                updatedAt: serverTimestamp()
            });
            console.log('✅ User updated');
            return { success: true };
        } catch (error) {
            console.error('❌ Update user error:', error);
            return { success: false, error: error.message };
        }
    }

    // ==================== SUBMISSIONS ====================

    async createSubmission(submissionData) {
        try {
            const submissionRef = doc(collection(this.db, 'submissions'));
            const submissionId = submissionRef.id;

            await setDoc(submissionRef, {
                ...submissionData,
                submissionId: submissionId,
                userId: this.currentUser.uid,
                createdAt: serverTimestamp(),
                status: 'pending'
            });

            console.log('✅ Submission created:', submissionId);
            return { success: true, submissionId: submissionId };
        } catch (error) {
            console.error('❌ Create submission error:', error);
            return { success: false, error: error.message };
        }
    }

    async getSubmissions(filters = {}) {
        try {
            let q = collection(this.db, 'submissions');
            
            // Apply filters
            if (filters.status) {
                q = query(q, where('status', '==', filters.status));
            }
            if (filters.userId) {
                q = query(q, where('userId', '==', filters.userId));
            }
            if (filters.companyId) {
                q = query(q, where('companyId', '==', filters.companyId));
            }

            // Order by timestamp
            q = query(q, orderBy('createdAt', 'desc'));

            const querySnapshot = await getDocs(q);
            const submissions = [];
            querySnapshot.forEach((doc) => {
                submissions.push({ id: doc.id, ...doc.data() });
            });

            console.log('✅ Submissions retrieved:', submissions.length);
            return { success: true, data: submissions };
        } catch (error) {
            console.error('❌ Get submissions error:', error);
            return { success: false, error: error.message };
        }
    }

    async updateSubmission(submissionId, data) {
        try {
            await updateDoc(doc(this.db, 'submissions', submissionId), {
                ...data,
                updatedAt: serverTimestamp()
            });
            console.log('✅ Submission updated:', submissionId);
            return { success: true };
        } catch (error) {
            console.error('❌ Update submission error:', error);
            return { success: false, error: error.message };
        }
    }

    // Real-time listener for submissions
    subscribeToSubmissions(callback, filters = {}) {
        try {
            let q = collection(this.db, 'submissions');
            
            if (filters.status) {
                q = query(q, where('status', '==', filters.status));
            }
            if (filters.companyId) {
                q = query(q, where('companyId', '==', filters.companyId));
            }

            q = query(q, orderBy('createdAt', 'desc'));

            const unsubscribe = onSnapshot(q, (snapshot) => {
                const submissions = [];
                snapshot.forEach((doc) => {
                    submissions.push({ id: doc.id, ...doc.data() });
                });
                callback(submissions);
            });

            return unsubscribe;
        } catch (error) {
            console.error('❌ Subscribe error:', error);
            return null;
        }
    }

    // ==================== FILE STORAGE ====================

    async uploadPhoto(file, path) {
        try {
            const storageRef = ref(this.storage, path);
            const snapshot = await uploadBytes(storageRef, file);
            const downloadURL = await getDownloadURL(snapshot.ref);
            
            console.log('✅ Photo uploaded:', path);
            return { success: true, url: downloadURL };
        } catch (error) {
            console.error('❌ Upload error:', error);
            return { success: false, error: error.message };
        }
    }

    async uploadPhotoFromBase64(base64Data, path) {
        try {
            // Convert base64 to blob
            const response = await fetch(base64Data);
            const blob = await response.blob();
            
            return await this.uploadPhoto(blob, path);
        } catch (error) {
            console.error('❌ Upload base64 error:', error);
            return { success: false, error: error.message };
        }
    }

    // ==================== CONFIGURATION ====================

    async getConfig() {
        try {
            const configDoc = await getDoc(doc(this.db, 'config', 'app'));
            if (configDoc.exists()) {
                return { success: true, data: configDoc.data() };
            } else {
                return { success: false, error: 'Config not found' };
            }
        } catch (error) {
            console.error('❌ Get config error:', error);
            return { success: false, error: error.message };
        }
    }

    async updateConfig(data) {
        try {
            await setDoc(doc(this.db, 'config', 'app'), {
                ...data,
                updatedAt: serverTimestamp()
            }, { merge: true });
            
            console.log('✅ Config updated');
            return { success: true };
        } catch (error) {
            console.error('❌ Update config error:', error);
            return { success: false, error: error.message };
        }
    }

    // ==================== AUDIT LOGS ====================

    async createAuditLog(logData) {
        try {
            const logRef = doc(collection(this.db, 'auditLogs'));
            
            await setDoc(logRef, {
                ...logData,
                userId: this.currentUser?.uid || 'system',
                timestamp: serverTimestamp()
            });

            return { success: true };
        } catch (error) {
            console.error('❌ Create audit log error:', error);
            return { success: false, error: error.message };
        }
    }

    async getAuditLogs(filters = {}) {
        try {
            let q = collection(this.db, 'auditLogs');
            
            if (filters.userId) {
                q = query(q, where('userId', '==', filters.userId));
            }
            if (filters.action) {
                q = query(q, where('action', '==', filters.action));
            }

            q = query(q, orderBy('timestamp', 'desc'));

            const querySnapshot = await getDocs(q);
            const logs = [];
            querySnapshot.forEach((doc) => {
                logs.push({ id: doc.id, ...doc.data() });
            });

            return { success: true, data: logs };
        } catch (error) {
            console.error('❌ Get audit logs error:', error);
            return { success: false, error: error.message };
        }
    }
}

// Export singleton instance
const firebaseService = new FirebaseService();
export default firebaseService;
