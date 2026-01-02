// Firebase Integration Layer for SnapSafe
// This file extends the app.js functionality with Firebase support

class FirebaseIntegration {
    constructor() {
        this.firebaseService = null;
        this.useFirebase = false;
        this.listeners = [];
    }

    // Initialize Firebase integration
    async init() {
        // Wait for Firebase service to be available
        if (window.firebaseService) {
            this.firebaseService = window.firebaseService;
            this.useFirebase = true;
            console.log('✅ Firebase integration enabled');
            return true;
        } else {
            console.log('⚠️ Firebase not available - using localStorage mode');
            return false;
        }
    }

    // ==================== AUTHENTICATION ====================

    async registerUser(email, password, userData) {
        if (!this.useFirebase) {
            // Fallback to localStorage
            return { success: true, user: { email } };
        }

        try {
            const result = await this.firebaseService.registerUser(email, password, userData);
            if (result.success) {
                // Create audit log
                await this.createAuditLog({
                    action: 'user_registered',
                    details: `New ${userData.role} registered: ${email}`,
                    companyId: userData.companyId
                });
            }
            return result;
        } catch (error) {
            console.error('Registration error:', error);
            return { success: false, error: error.message };
        }
    }

    async loginUser(email, password) {
        if (!this.useFirebase) {
            // Fallback to localStorage
            return { success: true, user: { email }, userData: { role: 'worker' } };
        }

        try {
            const result = await this.firebaseService.loginUser(email, password);
            if (result.success) {
                // Create audit log
                await this.createAuditLog({
                    action: 'user_login',
                    details: `User logged in: ${email}`,
                    companyId: result.userData.companyId
                });
            }
            return result;
        } catch (error) {
            console.error('Login error:', error);
            return { success: false, error: error.message };
        }
    }

    async logoutUser() {
        if (!this.useFirebase) {
            return { success: true };
        }

        try {
            const user = this.firebaseService.getCurrentUser();
            const result = await this.firebaseService.logoutUser();
            if (result.success) {
                // Create audit log
                await this.createAuditLog({
                    action: 'user_logout',
                    details: `User logged out: ${user?.email || 'unknown'}`
                });
            }
            return result;
        } catch (error) {
            console.error('Logout error:', error);
            return { success: false, error: error.message };
        }
    }

    getCurrentUser() {
        if (!this.useFirebase) return null;
        return this.firebaseService.getCurrentUser();
    }

    // ==================== SUBMISSIONS ====================

    async createSubmission(submissionData) {
        if (!this.useFirebase) {
            // Fallback to localStorage
            const submissionId = 'sub_' + Date.now();
            return { success: true, submissionId };
        }

        try {
            // Upload photos to Firebase Storage first
            const uploadedPhotos = {};
            
            if (submissionData.photos) {
                for (const [key, photoData] of Object.entries(submissionData.photos)) {
                    if (photoData && photoData.startsWith('data:image')) {
                        const user = this.firebaseService.getCurrentUser();
                        const companyId = submissionData.companyId || 'default';
                        const path = `ppe-photos/${companyId}/${user.uid}/${Date.now()}_${key}.jpg`;
                        const uploadResult = await this.firebaseService.uploadPhotoFromBase64(photoData, path);
                        
                        if (uploadResult.success) {
                            uploadedPhotos[key] = uploadResult.url;
                        } else {
                            console.warn(`Failed to upload ${key}:`, uploadResult.error);
                            uploadedPhotos[key] = photoData; // Fallback to base64
                        }
                    }
                }
            }

            // Upload signature if present
            let signatureUrl = submissionData.signature;
            if (submissionData.signature && submissionData.signature.startsWith('data:image')) {
                const user = this.firebaseService.getCurrentUser();
                const companyId = submissionData.companyId || 'default';
                const path = `signatures/${companyId}/${user.uid}/${Date.now()}_signature.png`;
                const uploadResult = await this.firebaseService.uploadPhotoFromBase64(
                    submissionData.signature,
                    path
                );
                
                if (uploadResult.success) {
                    signatureUrl = uploadResult.url;
                }
            }

            // Create submission document
            const dataToSubmit = {
                ...submissionData,
                photos: uploadedPhotos,
                signature: signatureUrl
            };

            const result = await this.firebaseService.createSubmission(dataToSubmit);
            
            if (result.success) {
                // Create audit log
                await this.createAuditLog({
                    action: 'submission_created',
                    details: `New PPE submission created`,
                    submissionId: result.submissionId,
                    companyId: submissionData.companyId
                });
            }

            return result;
        } catch (error) {
            console.error('Create submission error:', error);
            return { success: false, error: error.message };
        }
    }

    async getSubmissions(filters = {}) {
        if (!this.useFirebase) {
            // Fallback to localStorage
            const data = localStorage.getItem('snapSafeSubmissions');
            return { success: true, data: data ? JSON.parse(data) : [] };
        }

        try {
            return await this.firebaseService.getSubmissions(filters);
        } catch (error) {
            console.error('Get submissions error:', error);
            return { success: false, error: error.message };
        }
    }

    async updateSubmission(submissionId, data) {
        if (!this.useFirebase) {
            // Fallback to localStorage
            return { success: true };
        }

        try {
            const result = await this.firebaseService.updateSubmission(submissionId, data);
            
            if (result.success) {
                // Create audit log
                await this.createAuditLog({
                    action: 'submission_updated',
                    details: `Submission ${data.status || 'updated'}: ${submissionId}`,
                    submissionId: submissionId
                });
            }

            return result;
        } catch (error) {
            console.error('Update submission error:', error);
            return { success: false, error: error.message };
        }
    }

    subscribeToSubmissions(callback, filters = {}) {
        if (!this.useFirebase) {
            // Call callback immediately with localStorage data
            const data = localStorage.getItem('snapSafeSubmissions');
            callback(data ? JSON.parse(data) : []);
            return () => {}; // Return no-op unsubscribe function
        }

        const unsubscribe = this.firebaseService.subscribeToSubmissions(callback, filters);
        if (unsubscribe) {
            this.listeners.push(unsubscribe);
        }
        return unsubscribe;
    }

    // ==================== AUDIT LOGS ====================

    async createAuditLog(logData) {
        if (!this.useFirebase) {
            // Store in localStorage
            const logs = JSON.parse(localStorage.getItem('snapSafeAuditLogs') || '[]');
            logs.push({
                ...logData,
                timestamp: new Date().toISOString(),
                userId: 'local_user'
            });
            localStorage.setItem('snapSafeAuditLogs', JSON.stringify(logs));
            return { success: true };
        }

        try {
            return await this.firebaseService.createAuditLog(logData);
        } catch (error) {
            console.error('Create audit log error:', error);
            return { success: false, error: error.message };
        }
    }

    async getAuditLogs(filters = {}) {
        if (!this.useFirebase) {
            const logs = JSON.parse(localStorage.getItem('snapSafeAuditLogs') || '[]');
            return { success: true, data: logs };
        }

        try {
            return await this.firebaseService.getAuditLogs(filters);
        } catch (error) {
            console.error('Get audit logs error:', error);
            return { success: false, error: error.message };
        }
    }

    // ==================== CONFIG ====================

    async getConfig() {
        if (!this.useFirebase) {
            return {
                success: true,
                data: {
                    requiredPPE: JSON.parse(localStorage.getItem('snapSafeRequiredPPE') || '{}'),
                    aiEnabled: JSON.parse(localStorage.getItem('snapSafeAIEnabled') || 'true'),
                    acknowledgementText: localStorage.getItem('snapSafeAcknowledgementText') || ''
                }
            };
        }

        try {
            return await this.firebaseService.getConfig();
        } catch (error) {
            console.error('Get config error:', error);
            return { success: false, error: error.message };
        }
    }

    async updateConfig(data) {
        if (!this.useFirebase) {
            // Store in localStorage
            if (data.requiredPPE) {
                localStorage.setItem('snapSafeRequiredPPE', JSON.stringify(data.requiredPPE));
            }
            if (data.aiEnabled !== undefined) {
                localStorage.setItem('snapSafeAIEnabled', JSON.stringify(data.aiEnabled));
            }
            if (data.acknowledgementText) {
                localStorage.setItem('snapSafeAcknowledgementText', data.acknowledgementText);
            }
            return { success: true };
        }

        try {
            return await this.firebaseService.updateConfig(data);
        } catch (error) {
            console.error('Update config error:', error);
            return { success: false, error: error.message };
        }
    }

    // ==================== CLEANUP ====================

    cleanup() {
        // Unsubscribe from all listeners
        this.listeners.forEach(unsubscribe => {
            if (typeof unsubscribe === 'function') {
                unsubscribe();
            }
        });
        this.listeners = [];
    }
}

// Create singleton instance
window.firebaseIntegration = new FirebaseIntegration();

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => window.firebaseIntegration.init(), 100);
    });
} else {
    setTimeout(() => window.firebaseIntegration.init(), 100);
}
