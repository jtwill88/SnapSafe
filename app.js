// PPE Vault - PPE Compliance Application
// LocalStorage-based application with AI detection simulation

class PPEVaultApp {
    constructor() {
        this.currentUser = null;
        this.currentUserName = null;
        this.currentUserId = null;
        this.currentRole = null;
        this.submissions = this.loadSubmissions();
        this.currentImageData = null;
        this.currentSubmissionId = null;
        this.requiredPPE = this.loadRequiredPPE();
        this.currentPPEPhotos = {};
        this.finalPhoto = null;
        this.currentPhotoTarget = null;
        this.currentCameraStream = null;
        
        this.init();
    }

    init() {
        // Register service worker for PWA support
        this.registerServiceWorker();
        
        // Initialize event listeners
        this.setupLoginScreen();
        this.setupLoginFormScreen();
        this.setupDemoScreen();
        this.setupRegistrationScreens();
        this.setupWorkerScreen();
        this.setupSupervisorScreen();
        this.setupAdminScreen();
        this.setupModal();
        
        // Load trusted companies on home page
        this.loadTrustedCompanies();
        
        // Check for saved session
        const savedSession = localStorage.getItem('snapSafeSession');
        if (savedSession) {
            const session = JSON.parse(savedSession);
            this.currentUser = session.user;
            this.currentUserName = session.name || session.user;
            this.currentUserId = session.id || 'N/A';
            this.currentRole = session.role;
            const screenMap = {
                'worker': 'workerScreen',
                'supervisor': 'supervisorScreen',
                'admin': 'adminScreen'
            };
            this.showScreen(screenMap[session.role]);
            this.updateUserInfo();
        }

        // Update time every second
        setInterval(() => this.updateTime(), 1000);
    }

    async loadTrustedCompanies() {
        const container = document.getElementById('trustedCompanies');
        if (!container) return;

        try {
            // Check if Firebase is available
            if (typeof firebase === 'undefined' || !firebase.firestore) {
                console.log('Firebase not available, hiding companies section');
                container.style.display = 'none';
                return;
            }

            // Try to fetch company logos from Firebase Firestore
            const db = firebase.firestore();
            const companiesSnapshot = await db.collection('companyLogos')
                .where('active', '==', true)
                .orderBy('order', 'asc')
                .limit(6)
                .get();

            // If no companies found, hide the section
            if (companiesSnapshot.empty) {
                console.log('No companies found in Firebase');
                container.style.display = 'none';
                return;
            }

            // Build company list from Firebase data
            const companies = [];
            companiesSnapshot.forEach(doc => {
                const data = doc.data();
                if (data.imageUrl || data.name) {
                    companies.push({
                        name: data.name,
                        imageUrl: data.imageUrl,
                        color: data.color || '#2196F3'
                    });
                }
            });

            // If no valid companies, hide section
            if (companies.length === 0) {
                container.style.display = 'none';
                return;
            }

            // Display companies section
            container.style.display = 'block';
            container.innerHTML = `
                <p class="trusted-title">Trusted by leading companies</p>
                <div class="company-logos">
                    ${companies.map(company => {
                        if (company.imageUrl) {
                            return `
                                <div class="company-logo-wrapper">
                                    <img src="${company.imageUrl}" alt="${company.name}" class="company-logo-img" />
                                </div>
                            `;
                        } else {
                            return `
                                <div class="company-badge" style="background: ${company.color};">
                                    <span>${company.name.substring(0, 2).toUpperCase()}</span>
                                </div>
                            `;
                        }
                    }).join('')}
                </div>
            `;
        } catch (error) {
            // If Firebase query fails, hide the section silently
            console.log('Error loading companies from Firebase:', error);
            container.style.display = 'none';
        }
    }

    registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/service-worker.js')
                .then(registration => {
                    console.log('ServiceWorker registered:', registration);
                })
                .catch(error => {
                    console.log('ServiceWorker registration failed:', error);
                });
        }
    }

    // ==================== LOGIN ====================
    setupLoginScreen() {
        const employeeBtn = document.getElementById('employeeBtn');
        const employerBtn = document.getElementById('employerBtn');
        const loadDemoBtn = document.getElementById('loadDemoBtn');
        
        if (employeeBtn) {
            employeeBtn.addEventListener('click', () => this.showLoginForm('worker'));
        }
        if (employerBtn) {
            employerBtn.addEventListener('click', () => this.showLoginForm('supervisor'));
        }
        if (loadDemoBtn) {
            loadDemoBtn.addEventListener('click', () => {
                this.loadDemoData();
                this.showScreen('demoScreen');
                this.showToast('Demo data loaded - choose a role', 'success');
            });
        }
    }

    setupLoginFormScreen() {
        const loginSubmitBtn = document.getElementById('loginSubmitBtn');
        const backToMainBtn = document.getElementById('backToMainBtn');
        const loginUsername = document.getElementById('loginUsername');
        const loginPassword = document.getElementById('loginPassword');
        const registerEmployeeLinkFromLogin = document.getElementById('registerEmployeeLinkFromLogin');
        const registerEmployerLinkFromLogin = document.getElementById('registerEmployerLinkFromLogin');
        const forgotPasswordLink = document.getElementById('forgotPasswordLink');

        if (loginSubmitBtn) {
            loginSubmitBtn.addEventListener('click', () => this.handleLoginSubmit());
        }

        if (backToMainBtn) {
            backToMainBtn.addEventListener('click', () => {
                this.showScreen('loginScreen');
                if (loginUsername) loginUsername.value = '';
                if (loginPassword) loginPassword.value = '';
                this.hideLoginMessages();
            });
        }
        
        if (registerEmployeeLinkFromLogin) {
            registerEmployeeLinkFromLogin.addEventListener('click', (e) => {
                e.preventDefault();
                this.showScreen('registerEmployeeScreen');
            });
        }
        
        if (registerEmployerLinkFromLogin) {
            registerEmployerLinkFromLogin.addEventListener('click', (e) => {
                e.preventDefault();
                this.showScreen('registerEmployerScreen');
            });
        }

        if (forgotPasswordLink) {
            forgotPasswordLink.addEventListener('click', (e) => {
                e.preventDefault();
                this.handleForgotPassword();
            });
        }

        // Allow Enter key to submit
        if (loginPassword) {
            loginPassword.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.handleLoginSubmit();
                }
            });
        }
    }

    showLoginError(message) {
        const errorEl = document.getElementById('loginErrorMessage');
        if (errorEl) {
            errorEl.textContent = message;
            errorEl.style.display = 'flex';
        }
        const successEl = document.getElementById('loginSuccessMessage');
        if (successEl) {
            successEl.style.display = 'none';
        }
    }

    showLoginSuccess() {
        const successEl = document.getElementById('loginSuccessMessage');
        if (successEl) {
            successEl.style.display = 'flex';
        }
        const errorEl = document.getElementById('loginErrorMessage');
        if (errorEl) {
            errorEl.style.display = 'none';
        }
    }

    hideLoginMessages() {
        const errorEl = document.getElementById('loginErrorMessage');
        const successEl = document.getElementById('loginSuccessMessage');
        if (errorEl) errorEl.style.display = 'none';
        if (successEl) successEl.style.display = 'none';
    }

    setLoginLoading(loading) {
        const btn = document.getElementById('loginSubmitBtn');
        if (btn) {
            if (loading) {
                btn.classList.add('loading');
                btn.disabled = true;
            } else {
                btn.classList.remove('loading');
                btn.disabled = false;
            }
        }
    }

    async handleForgotPassword() {
        const email = document.getElementById('loginUsername').value;
        
        if (!email) {
            this.showLoginError('Please enter your email address first');
            return;
        }

        if (!window.firebaseService) {
            this.showLoginError('Firebase not initialized. Please refresh the page.');
            return;
        }

        try {
            this.setLoginLoading(true);
            await window.firebaseService.resetPassword(email);
            this.showLoginSuccess();
            setTimeout(() => {
                this.showToast('Password reset email sent! Check your inbox.', 'success');
                this.hideLoginMessages();
            }, 2000);
        } catch (error) {
            console.error('Password reset error:', error);
            let errorMessage = 'Failed to send password reset email';
            
            if (error.message.includes('user-not-found')) {
                errorMessage = 'No account found with this email address';
            } else if (error.message.includes('invalid-email')) {
                errorMessage = 'Invalid email address format';
            }
            
            this.showLoginError(errorMessage);
        } finally {
            this.setLoginLoading(false);
        }
    }

    showLoginForm(role) {
        this.pendingLoginRole = role;
        const title = document.getElementById('loginFormTitle');
        if (title) {
            title.textContent = role === 'worker' ? 'Employee Login' : 'Employer Login';
        }
        
        // Show appropriate registration link
        const employeeRegLink = document.getElementById('employeeRegisterLink');
        const employerRegLink = document.getElementById('employerRegisterLink');
        if (employeeRegLink && employerRegLink) {
            if (role === 'worker') {
                employeeRegLink.style.display = 'block';
                employerRegLink.style.display = 'none';
            } else {
                employeeRegLink.style.display = 'none';
                employerRegLink.style.display = 'block';
            }
        }
        
        this.showScreen('loginFormScreen');
    }

    setupRegistrationScreens() {
        // Employee Registration
        const registerEmployeeSubmitBtn = document.getElementById('registerEmployeeSubmitBtn');
        const backToLoginFromRegEmployee = document.getElementById('backToLoginFromRegEmployee');
        
        if (registerEmployeeSubmitBtn) {
            registerEmployeeSubmitBtn.addEventListener('click', () => this.handleEmployeeRegistration());
        }
        
        if (backToLoginFromRegEmployee) {
            backToLoginFromRegEmployee.addEventListener('click', () => this.showScreen('loginScreen'));
        }
        
        // Employer Registration
        const registerEmployerSubmitBtn = document.getElementById('registerEmployerSubmitBtn');
        const backToLoginFromRegEmployer = document.getElementById('backToLoginFromRegEmployer');
        
        if (registerEmployerSubmitBtn) {
            registerEmployerSubmitBtn.addEventListener('click', () => this.handleEmployerRegistration());
        }
        
        if (backToLoginFromRegEmployer) {
            backToLoginFromRegEmployer.addEventListener('click', () => this.showScreen('loginScreen'));
        }
    }

    async handleEmployeeRegistration() {
        const companyCode = document.getElementById('regEmployeeCompanyCode').value.trim().toUpperCase();
        const employeeCode = document.getElementById('regEmployeeCode').value.trim().toUpperCase();
        const name = document.getElementById('regEmployeeName').value.trim();
        const email = document.getElementById('regEmployeeEmail').value.trim();
        const password = document.getElementById('regEmployeePassword').value.trim();
        
        console.log('🔵 Registration attempt:', { companyCode, employeeCode, name, email });
        
        if (!companyCode || !employeeCode || !name || !email || !password) {
            this.showToast('Please fill in all fields', 'error');
            return;
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            this.showToast('Please enter a valid email address', 'error');
            console.error('❌ Invalid email format:', email);
            return;
        }

        // Validate password (min 6 characters)
        if (password.length < 6) {
            this.showToast('Password must be at least 6 characters', 'error');
            return;
        }
        
        // Check if Firebase is available
        if (!window.firebaseService) {
            console.error('❌ Firebase service not available!');
            console.log('⏳ Waiting for Firebase to initialize...');
            
            // Wait up to 5 seconds for Firebase to initialize
            let attempts = 0;
            while (!window.firebaseService && attempts < 10) {
                await new Promise(resolve => setTimeout(resolve, 500));
                attempts++;
            }
            
            if (!window.firebaseService) {
                this.showToast('Firebase not ready. Please refresh the page.', 'error');
                console.error('❌ Firebase failed to initialize after waiting');
                return;
            } else {
                console.log('✅ Firebase ready after waiting');
            }
        }

        // Show loading
        this.showToast('Verifying your codes...', 'info');
        console.log('🔍 Verifying company code and employee code...');
        
        try {
            // Step 1: Verify company code and employee code match
            const employeeSnapshot = await window.firebaseService.db
                .collection('companies')
                .doc(companyCode)
                .collection('employees')
                .where('employeeCode', '==', employeeCode)
                .get();

            if (employeeSnapshot.empty) {
                this.showToast('❌ Invalid company code or employee code. Please check and try again.', 'error');
                console.error('❌ No matching employee found with codes:', { companyCode, employeeCode });
                return;
            }

            // Get the employee record
            const employeeDoc = employeeSnapshot.docs[0];
            const employeeData = employeeDoc.data();
            const employeeRef = employeeDoc.ref;

            console.log('✅ Codes verified! Employee found:', employeeData.name);

            // Check if employee has already registered
            if (employeeData.status === 'active' && employeeData.userId) {
                this.showToast('❌ This employee has already registered. Please login.', 'error');
                return;
            }

            // Step 2: Create Firebase Auth account
            this.showToast('Creating your account...', 'info');
            console.log('📤 Creating Firebase Auth user...');
            
            const result = await window.firebaseService.registerUser(email, password, {
                name: name,
                role: 'worker',
                companyCode: companyCode,
                employeeCode: employeeCode
            });

            console.log('📥 Registration result:', result);

            if (result.success) {
                console.log('✅ Firebase Auth successful!');
                
                // Step 3: Update employee record with userId and status
                await employeeRef.update({
                    userId: result.user.uid,
                    status: 'active',
                    registeredAt: new Date().toISOString(),
                    email: email // Update with actual email used for registration
                });

                console.log('✅ Employee record updated with userId');
                
                this.showToast('✅ Account created successfully! Please login', 'success');
                this.showScreen('loginFormScreen');
                this.pendingLoginRole = 'worker';
                
                // Clear form
                document.getElementById('regEmployeeCompanyCode').value = '';
                document.getElementById('regEmployeeCode').value = '';
                document.getElementById('regEmployeeName').value = '';
                document.getElementById('regEmployeeEmail').value = '';
                document.getElementById('regEmployeePassword').value = '';
                
                // Pre-fill login email
                document.getElementById('loginUsername').value = email;
            } else {
                // Handle specific Firebase errors
                console.error('❌ Registration failed:', result.error);
                let errorMessage = result.error || 'Registration failed';
                
                if (errorMessage.includes('email-already-in-use')) {
                    errorMessage = 'This email is already registered. Please login or use a different email.';
                } else if (errorMessage.includes('weak-password')) {
                    errorMessage = 'Password is too weak. Please use at least 6 characters.';
                } else if (errorMessage.includes('invalid-email')) {
                    errorMessage = 'Invalid email address format.';
                } else if (errorMessage.includes('network-request-failed')) {
                    errorMessage = 'Network error. Please check your internet connection.';
                }
                
                this.showToast('❌ ' + errorMessage, 'error');
            }
        } catch (error) {
            console.error('❌ Registration exception:', error);
            this.showToast('❌ Registration failed: ' + error.message, 'error');
        }
    }

    async handleEmployerRegistration() {
        const company = document.getElementById('regEmployerCompany').value.trim();
        const name = document.getElementById('regEmployerName').value.trim();
        const email = document.getElementById('regEmployerEmail').value.trim();
        const username = document.getElementById('regEmployerUsername').value.trim();
        const password = document.getElementById('regEmployerPassword').value.trim();
        
        if (!company || !name || !email || !username || !password) {
            this.showToast('Please fill in all fields', 'error');
            return;
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            this.showToast('Please enter a valid email address', 'error');
            return;
        }

        // Validate password
        if (password.length < 6) {
            this.showToast('Password must be at least 6 characters', 'error');
            return;
        }
        
        // Check if Firebase is available
        if (!window.firebaseService) {
            this.showToast('Firebase not initialized. Please refresh the page.', 'error');
            console.error('Firebase service not available');
            return;
        }

        // Show loading
        this.showToast('Creating account...', 'info');
        
        try {
            // Register user with Firebase
            const result = await window.firebaseService.registerUser(email, password, {
                name: name,
                role: 'supervisor',
                companyId: company.toLowerCase().replace(/\s+/g, '-'),
                companyName: company,
                username: username
            });

            if (result.success) {
                this.showToast('✅ Registration successful! Please login', 'success');
                this.showScreen('loginFormScreen');
                this.pendingLoginRole = 'supervisor';
                
                // Clear form
                document.getElementById('regEmployerCompany').value = '';
                document.getElementById('regEmployerName').value = '';
                document.getElementById('regEmployerEmail').value = '';
                document.getElementById('regEmployerUsername').value = '';
                document.getElementById('regEmployerPassword').value = '';
            } else {
                // Handle specific Firebase errors
                let errorMessage = result.error || 'Registration failed';
                
                if (errorMessage.includes('email-already-in-use')) {
                    errorMessage = 'This email is already registered. Please use a different email or login.';
                } else if (errorMessage.includes('weak-password')) {
                    errorMessage = 'Password is too weak. Please use at least 6 characters.';
                } else if (errorMessage.includes('invalid-email')) {
                    errorMessage = 'Invalid email address format.';
                }
                
                this.showToast('❌ ' + errorMessage, 'error');
                console.error('Registration error:', result.error);
            }
        } catch (error) {
            this.showToast('❌ Registration failed: ' + error.message, 'error');
            console.error('Registration exception:', error);
        }
    }

    setupSignature() {
        const canvas = document.getElementById('signatureCanvas');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        let isDrawing = false;
        let lastX = 0;
        let lastY = 0;
        
        // Set canvas size
        canvas.width = canvas.offsetWidth;
        canvas.height = 150;
        
        // Configure drawing style
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        const startDrawing = (e) => {
            isDrawing = true;
            const rect = canvas.getBoundingClientRect();
            const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
            const y = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
            lastX = x;
            lastY = y;
            this.signatureData = 'started';
        };
        
        const draw = (e) => {
            if (!isDrawing) return;
            e.preventDefault();
            
            const rect = canvas.getBoundingClientRect();
            const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
            const y = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
            
            ctx.beginPath();
            ctx.moveTo(lastX, lastY);
            ctx.lineTo(x, y);
            ctx.stroke();
            
            lastX = x;
            lastY = y;
        };
        
        const stopDrawing = () => {
            if (isDrawing) {
                isDrawing = false;
                this.signatureData = canvas.toDataURL();
                this.updateSubmitButton();
            }
        };
        
        // Mouse events
        canvas.addEventListener('mousedown', startDrawing);
        canvas.addEventListener('mousemove', draw);
        canvas.addEventListener('mouseup', stopDrawing);
        canvas.addEventListener('mouseout', stopDrawing);
        
        // Touch events
        canvas.addEventListener('touchstart', startDrawing);
        canvas.addEventListener('touchmove', draw);
        canvas.addEventListener('touchend', stopDrawing);
        
        // Clear button
        const clearBtn = document.getElementById('clearSignatureBtn');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                this.signatureData = null;
                this.updateSubmitButton();
            });
        }
    }

    async handleLoginSubmit() {
        const email = document.getElementById('loginUsername').value.trim();
        const password = document.getElementById('loginPassword').value.trim();

        console.log('🔵 Login attempt:', { email });
        
        // Hide previous messages
        this.hideLoginMessages();

        if (!email || !password) {
            this.showLoginError('Please enter email and password');
            return;
        }

        // Check if Firebase is available
        if (!window.firebaseService) {
            console.error('❌ Firebase service not available!');
            console.log('⏳ Waiting for Firebase to initialize...');
            
            // Wait up to 5 seconds for Firebase to initialize
            let attempts = 0;
            while (!window.firebaseService && attempts < 10) {
                await new Promise(resolve => setTimeout(resolve, 500));
                attempts++;
            }
            
            if (!window.firebaseService) {
                console.warn('❌ Firebase not available, trying demo login...');
                // Fallback to demo login if Firebase not available
                if (email === 'admin' && password === 'admin') {
                    this.quickLogin(this.pendingLoginRole, email);
                    document.getElementById('loginUsername').value = '';
                    document.getElementById('loginPassword').value = '';
                } else {
                    this.showLoginError('Firebase not ready. Please refresh the page.');
                }
                return;
            } else {
                console.log('✅ Firebase ready after waiting');
            }
        }

        // Show loading state
        this.setLoginLoading(true);
        console.log('📤 Sending login request to Firebase...');

        try {
            // Try to login with Firebase
            console.log('🔐 Calling firebaseService.loginUser...');
            const result = await window.firebaseService.loginUser(email, password);

            console.log('📥 Login result:', result);

            if (result.success) {
                // Login successful
                const userData = result.userData;
                const user = result.user;

                console.log('✅ Login successful!');
                console.log('👤 User:', user.email);
                console.log('📊 User data:', userData);

                // Validate user role matches the login type
                const userRole = userData.role || 'worker';
                const expectedLoginType = this.pendingLoginRole || 'worker';
                
                // Check if role matches the selected login type
                if (expectedLoginType === 'worker' && userRole !== 'worker') {
                    // Employee login but user is not a worker
                    console.log('❌ Role mismatch: Expected worker, got', userRole);
                    this.showLoginError('This account is not an employee account. Please use the Employer login.');
                    // Sign out the user
                    await window.firebaseService.auth.signOut();
                    return;
                } else if (expectedLoginType === 'supervisor' && userRole === 'worker') {
                    // Employer login but user is a worker
                    console.log('❌ Role mismatch: Expected supervisor/admin, got worker');
                    this.showLoginError('This account is not an employer account. Please use the Employee login.');
                    // Sign out the user
                    await window.firebaseService.auth.signOut();
                    return;
                }

                this.currentUser = user.email;
                this.currentUserName = userData.name || user.email;
                this.currentUserId = userData.employeeId || user.uid;
                this.currentRole = userRole;
                this.isDemoMode = false; // Not demo mode for real login

                // Save session
                localStorage.setItem('companyCode', userData.companyCode || '');
                localStorage.setItem('isDemoMode', 'false');
                localStorage.setItem('snapSafeSession', JSON.stringify({
                    user: user.email,
                    name: userData.name,
                    id: userData.employeeId || user.uid,
                    role: userData.role,
                    uid: user.uid,
                    companyCode: userData.companyCode,
                    isDemoMode: false
                }));

                // Clear form
                document.getElementById('loginUsername').value = '';
                document.getElementById('loginPassword').value = '';
                
                // Show success animation
                this.showLoginSuccess();

                // Navigate to appropriate screen after success animation
                const screenMap = {
                    'worker': 'workerScreen',
                    'supervisor': 'supervisorScreen',
                    'admin': 'adminScreen'
                };
                
                setTimeout(() => {
                    this.showToast('✅ Welcome back, ' + userData.name + '!', 'success');
                    this.showScreen(screenMap[userData.role] || 'workerScreen');
                    this.updateUserInfo();
                    this.hideLoginMessages();
                }, 1500);
            } else {
                // Handle specific Firebase errors
                console.error('❌ Login failed:', result.error);
                let errorMessage = result.error || 'Login failed';
                
                if (errorMessage.includes('user-not-found') || errorMessage.includes('wrong-password') || errorMessage.includes('invalid-credential')) {
                    errorMessage = 'Invalid email or password. Please check your credentials and try again.';
                } else if (errorMessage.includes('invalid-email')) {
                    errorMessage = 'Please enter a valid email address.';
                } else if (errorMessage.includes('too-many-requests')) {
                    errorMessage = 'Too many failed attempts. Please try again later.';
                } else if (errorMessage.includes('network-request-failed')) {
                    errorMessage = 'Network error. Please check your internet connection.';
                }
                
                this.showLoginError(errorMessage);
            }
        } catch (error) {
            console.error('❌ Login exception:', error);
            this.showLoginError('Login failed: ' + error.message);
        } finally {
            this.setLoginLoading(false);
        }
    }

    setupDemoScreen() {
        const demoEmployeeBtn = document.getElementById('demoEmployeeBtn');
        const demoSupervisorBtn = document.getElementById('demoSupervisorBtn');
        const backToLoginBtn = document.getElementById('backToLoginBtn');

        if (demoEmployeeBtn) {
            demoEmployeeBtn.addEventListener('click', () => {
                this.quickLogin('worker');
            });
        }

        if (demoSupervisorBtn) {
            demoSupervisorBtn.addEventListener('click', () => {
                this.quickLogin('supervisor');
            });
        }

        if (backToLoginBtn) {
            backToLoginBtn.addEventListener('click', () => {
                this.showScreen('loginScreen');
            });
        }
    }

    quickLogin(role, customUsername = null) {
        // Generate a simple username based on role or use custom username
        const defaultUsername = role === 'worker' ? 'Employee User' : 'Supervisor User';
        const username = customUsername || defaultUsername;
        
        // For demo, set name and ID
        const name = role === 'worker' ? 'John Smith' : 'Sarah Johnson';
        const id = role === 'worker' ? 'EMP-1001' : 'SUP-2001';
        
        this.currentUser = username;
        this.currentUserName = name;
        this.currentUserId = id;
        this.currentRole = role;
        this.isDemoMode = true; // Mark as demo mode

        // Set demo company code for configuration features
        const demoCompanyCode = 'DEMO-1234';
        localStorage.setItem('companyCode', demoCompanyCode);
        localStorage.setItem('isDemoMode', 'true');

        // Pre-populate demo data
        this.createDemoData();

        // Save session
        localStorage.setItem('snapSafeSession', JSON.stringify({
            user: username,
            name: name,
            id: id,
            role: role,
            companyCode: demoCompanyCode,
            isDemoMode: true
        }));

        const screenMap = {
            'worker': 'workerScreen',
            'supervisor': 'supervisorScreen',
            'admin': 'adminScreen'
        };
        this.showScreen(screenMap[role]);
        this.updateUserInfo();
        
        // Initialize configuration data for supervisor/admin
        if (role === 'supervisor' || role === 'admin') {
            this.initializeConfigurationTab();
        }
        
        this.showToast(`Welcome, ${username}!`, 'success');
    }

    createDemoData() {
        console.log('🎬 Creating demo data...');
        
        // Create demo employees
        const demoEmployees = [
            {
                id: 'demo-emp-1',
                name: 'Mike Johnson',
                email: 'mike.johnson@example.com',
                phone: '(555) 123-4567',
                employeeCode: 'EMP-ABC123',
                sites: [
                    { siteCode: 'SITE-MAIN01', siteName: 'Main Warehouse' },
                    { siteCode: 'SITE-CONST1', siteName: 'Construction Site A' }
                ],
                status: 'active'
            },
            {
                id: 'demo-emp-2',
                name: 'Sarah Williams',
                email: 'sarah.williams@example.com',
                phone: '(555) 234-5678',
                employeeCode: 'EMP-XYZ789',
                sites: [
                    { siteCode: 'SITE-CONST1', siteName: 'Construction Site A' }
                ],
                status: 'active'
            },
            {
                id: 'demo-emp-3',
                name: 'David Martinez',
                email: 'david.martinez@example.com',
                phone: '(555) 345-6789',
                employeeCode: 'EMP-DEF456',
                sites: [
                    { siteCode: 'SITE-MANUF1', siteName: 'Manufacturing Floor' },
                    { siteCode: 'SITE-MAIN01', siteName: 'Main Warehouse' }
                ],
                status: 'active'
            },
            {
                id: 'demo-emp-4',
                name: 'Emily Chen',
                email: 'emily.chen@example.com',
                phone: '(555) 456-7890',
                employeeCode: 'EMP-GHI789',
                sites: [
                    { siteCode: 'SITE-MAIN01', siteName: 'Main Warehouse' },
                    { siteCode: 'SITE-CONST1', siteName: 'Construction Site A' },
                    { siteCode: 'SITE-MANUF1', siteName: 'Manufacturing Floor' }
                ],
                status: 'active'
            }
        ];
        localStorage.setItem('demoEmployees', JSON.stringify(demoEmployees));
        console.log('✅ Demo employees created:', demoEmployees.length);

        // Create demo sites
        const demoSites = [
            {
                id: 'demo-site-1',
                name: 'Main Warehouse',
                address: '123 Industrial Blvd, City, State 12345',
                siteCode: 'SITE-MAIN01',
                requiredPPE: ['Hard Hat', 'Safety Glasses', 'Steel Toe Boots', 'High-Vis Vest'],
                customPPE: ['Loading Dock Vest']
            },
            {
                id: 'demo-site-2',
                name: 'Construction Site A',
                address: '456 Building Ave, City, State 12345',
                siteCode: 'SITE-CONST1',
                requiredPPE: ['Hard Hat', 'Safety Glasses', 'Steel Toe Boots', 'High-Vis Vest', 'Gloves', 'Fall Protection'],
                customPPE: ['Harness', 'Tool Belt']
            },
            {
                id: 'demo-site-3',
                name: 'Manufacturing Floor',
                address: '789 Factory Road, City, State 12345',
                siteCode: 'SITE-MANUF1',
                requiredPPE: ['Safety Glasses', 'Ear Protection', 'Steel Toe Boots', 'Gloves'],
                customPPE: ['Machine Guard Key', 'Cut-Resistant Sleeves']
            }
        ];
        localStorage.setItem('demoSites', JSON.stringify(demoSites));
        console.log('✅ Demo sites created:', demoSites.length);

        // Create demo AI settings
        const demoAISettings = {
            enabled: true,
            autoFlag: true,
            confidenceLevel: 'medium',
            requireReview: true
        };
        localStorage.setItem('demoAISettings', JSON.stringify(demoAISettings));
        console.log('✅ Demo AI settings created');

        // Create demo submissions with realistic history
        const now = Date.now();
        const demoSubmissions = [
            // Past 30 days - approved submissions
            {
                id: 'demo-sub-1',
                worker: 'Mike Johnson',
                site: 'Main Warehouse',
                timestamp: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
                status: 'approved',
                photo: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iIzRBOTBFMiIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjI0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+UFBFIFBob3RvPC90ZXh0Pjwvc3ZnPg==',
                reviewedBy: 'Supervisor Admin',
                reviewedAt: new Date(now - 2 * 24 * 60 * 60 * 1000 + 3600000).toISOString(),
                notes: 'All PPE requirements met'
            },
            {
                id: 'demo-sub-2',
                worker: 'Sarah Williams',
                site: 'Construction Site A',
                timestamp: new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
                status: 'approved',
                photo: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI0ZGNkIwMCIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjI0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+UFBFIFBob3RvPC90ZXh0Pjwvc3ZnPg==',
                reviewedBy: 'Supervisor Admin',
                reviewedAt: new Date(now - 3 * 24 * 60 * 60 * 1000 + 7200000).toISOString(),
                notes: 'Compliant'
            },
            {
                id: 'demo-sub-3',
                worker: 'David Martinez',
                site: 'Manufacturing Floor',
                timestamp: new Date(now - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago
                status: 'approved',
                photo: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iIzI4QTc0NSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjI0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+UFBFIFBob3RvPC90ZXh0Pjwvc3ZnPg==',
                reviewedBy: 'Supervisor Admin',
                reviewedAt: new Date(now - 5 * 24 * 60 * 60 * 1000 + 3600000).toISOString(),
                notes: 'All safety requirements met'
            },
            {
                id: 'demo-sub-4',
                worker: 'Emily Chen',
                site: 'Main Warehouse',
                timestamp: new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString(), // 1 week ago
                status: 'approved',
                photo: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI0ZGRDcwMCIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjI0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+UFBFIFBob3RvPC90ZXh0Pjwvc3ZnPg==',
                reviewedBy: 'Supervisor Admin',
                reviewedAt: new Date(now - 7 * 24 * 60 * 60 * 1000 + 3600000).toISOString(),
                notes: 'Approved'
            },
            {
                id: 'demo-sub-5',
                worker: 'Mike Johnson',
                site: 'Construction Site A',
                timestamp: new Date(now - 10 * 24 * 60 * 60 * 1000).toISOString(), // 10 days ago
                status: 'approved',
                photo: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iIzZBNEMzMSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjI0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+UFBFIFBob3RvPC90ZXh0Pjwvc3ZnPg==',
                reviewedBy: 'Supervisor Admin',
                reviewedAt: new Date(now - 10 * 24 * 60 * 60 * 1000 + 3600000).toISOString()
            },
            {
                id: 'demo-sub-6',
                worker: 'Sarah Williams',
                site: 'Construction Site A',
                timestamp: new Date(now - 12 * 24 * 60 * 60 * 1000).toISOString(), // 12 days ago
                status: 'flagged',
                photo: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI0ZGQzcwNyIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjI0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+UFBFIFBob3RvPC90ZXh0Pjwvc3ZnPg==',
                reviewedBy: 'Supervisor Admin',
                reviewedAt: new Date(now - 12 * 24 * 60 * 60 * 1000 + 3600000).toISOString(),
                notes: 'Hard hat not properly secured'
            },
            {
                id: 'demo-sub-7',
                worker: 'David Martinez',
                site: 'Main Warehouse',
                timestamp: new Date(now - 14 * 24 * 60 * 60 * 1000).toISOString(), // 2 weeks ago
                status: 'approved',
                photo: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iIzIxOTZGMyIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjI0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+UFBFIFBob3RvPC90ZXh0Pjwvc3ZnPg==',
                reviewedBy: 'Supervisor Admin',
                reviewedAt: new Date(now - 14 * 24 * 60 * 60 * 1000 + 3600000).toISOString()
            },
            {
                id: 'demo-sub-8',
                worker: 'Emily Chen',
                site: 'Manufacturing Floor',
                timestamp: new Date(now - 15 * 24 * 60 * 60 * 1000).toISOString(), // 15 days ago
                status: 'approved',
                photo: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iIzlDMjdCMCIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjI0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+UFBFIFBob3RvPC90ZXh0Pjwvc3ZnPg==',
                reviewedBy: 'Supervisor Admin',
                reviewedAt: new Date(now - 15 * 24 * 60 * 60 * 1000 + 3600000).toISOString()
            },
            {
                id: 'demo-sub-9',
                worker: 'Mike Johnson',
                site: 'Main Warehouse',
                timestamp: new Date(now - 18 * 24 * 60 * 60 * 1000).toISOString(), // 18 days ago
                status: 'denied',
                photo: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI0RDMzU0NSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjI0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+UFBFIFBob3RvPC90ZXh0Pjwvc3ZnPg==',
                reviewedBy: 'Supervisor Admin',
                reviewedAt: new Date(now - 18 * 24 * 60 * 60 * 1000 + 3600000).toISOString(),
                notes: 'Missing safety glasses'
            },
            {
                id: 'demo-sub-10',
                worker: 'Sarah Williams',
                site: 'Construction Site A',
                timestamp: new Date(now - 21 * 24 * 60 * 60 * 1000).toISOString(), // 3 weeks ago
                status: 'approved',
                photo: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iIzAwOTY4OCIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjI0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+UFBFIFBob3RvPC90ZXh0Pjwvc3ZnPg==',
                reviewedBy: 'Supervisor Admin',
                reviewedAt: new Date(now - 21 * 24 * 60 * 60 * 1000 + 3600000).toISOString()
            },
            {
                id: 'demo-sub-11',
                worker: 'David Martinez',
                site: 'Manufacturing Floor',
                timestamp: new Date(now - 25 * 24 * 60 * 60 * 1000).toISOString(), // 25 days ago
                status: 'approved',
                photo: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iIzYwN0Q4QiIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjI0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+UFBFIFBob3RvPC90ZXh0Pjwvc3ZnPg==',
                reviewedBy: 'Supervisor Admin',
                reviewedAt: new Date(now - 25 * 24 * 60 * 60 * 1000 + 3600000).toISOString()
            },
            {
                id: 'demo-sub-12',
                worker: 'Emily Chen',
                site: 'Construction Site A',
                timestamp: new Date(now - 28 * 24 * 60 * 60 * 1000).toISOString(), // 28 days ago
                status: 'approved',
                photo: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iIzc5NTU0OCIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjI0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+UFBFIFBob3RvPC90ZXh0Pjwvc3ZnPg==',
                reviewedBy: 'Supervisor Admin',
                reviewedAt: new Date(now - 28 * 24 * 60 * 60 * 1000 + 3600000).toISOString()
            },
            // Recent pending submissions
            {
                id: 'demo-sub-13',
                worker: 'Mike Johnson',
                site: 'Main Warehouse',
                timestamp: new Date(now - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
                status: 'pending',
                photo: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iIzNCNEZCMiIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjI0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+UFBFIFBob3RvPC90ZXh0Pjwvc3ZnPg=='
            },
            {
                id: 'demo-sub-14',
                worker: 'Sarah Williams',
                site: 'Construction Site A',
                timestamp: new Date(now - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
                status: 'pending',
                photo: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iIzU1NkU4QiIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjI0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+UFBFIFBob3RvPC90ZXh0Pjwvc3ZnPg=='
            }
        ];
        
        localStorage.setItem('demoSubmissions', JSON.stringify(demoSubmissions));
        this.submissions = demoSubmissions;
        console.log('✅ Demo submissions created:', demoSubmissions.length);
    }

    loadDemoData() {
        // Generate sample image (simple colored rectangle as base64)
        const createSampleImage = (color) => {
            const canvas = document.createElement('canvas');
            canvas.width = 400;
            canvas.height = 300;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, 400, 300);
            ctx.fillStyle = '#fff';
            ctx.font = '24px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('Sample PPE Photo', 200, 150);
            return canvas.toDataURL('image/png');
        };

        // Generate person wearing PPE image
        const createPersonWithPPE = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 400;
            canvas.height = 500;
            const ctx = canvas.getContext('2d');
            
            // Background
            ctx.fillStyle = '#f0f0f0';
            ctx.fillRect(0, 0, 400, 500);
            
            // Person body
            ctx.fillStyle = '#4A90E2';
            ctx.fillRect(150, 300, 100, 150);
            
            // Person head/neck
            ctx.fillStyle = '#F4C2A8';
            ctx.fillRect(175, 220, 50, 80);
            
            // Hard hat
            ctx.fillStyle = '#FFD700';
            ctx.beginPath();
            ctx.ellipse(200, 200, 60, 30, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFA500';
            ctx.fillRect(140, 200, 120, 15);
            
            // Safety vest
            ctx.fillStyle = '#FF6B00';
            ctx.fillRect(130, 300, 140, 100);
            // Reflective stripes
            ctx.fillStyle = '#FFFF00';
            ctx.fillRect(140, 340, 120, 8);
            ctx.fillRect(140, 360, 120, 8);
            
            // Safety glasses
            ctx.fillStyle = '#333';
            ctx.fillRect(170, 240, 25, 8);
            ctx.fillRect(205, 240, 25, 8);
            ctx.strokeStyle = '#333';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(182, 244, 12, 0, Math.PI * 2);
            ctx.arc(218, 244, 12, 0, Math.PI * 2);
            ctx.stroke();
            
            // Label
            ctx.fillStyle = '#333';
            ctx.font = '18px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('Worker with Full PPE', 200, 470);
            
            return canvas.toDataURL('image/png');
        };

        const personPhoto = createPersonWithPPE();

        // Create sample signature
        const createSignature = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 300;
            canvas.height = 150;
            const ctx = canvas.getContext('2d');
            
            // Background
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, 300, 150);
            
            // Signature drawing
            ctx.strokeStyle = '#003366';
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            
            // Draw a signature-like curve
            ctx.beginPath();
            ctx.moveTo(40, 90);
            ctx.quadraticCurveTo(60, 60, 80, 85);
            ctx.quadraticCurveTo(90, 100, 100, 85);
            ctx.quadraticCurveTo(110, 70, 120, 80);
            ctx.stroke();
            
            ctx.beginPath();
            ctx.moveTo(130, 80);
            ctx.quadraticCurveTo(145, 65, 160, 75);
            ctx.quadraticCurveTo(170, 82, 175, 70);
            ctx.stroke();
            
            ctx.beginPath();
            ctx.moveTo(185, 85);
            ctx.lineTo(195, 70);
            ctx.moveTo(185, 70);
            ctx.lineTo(195, 85);
            ctx.stroke();
            
            ctx.beginPath();
            ctx.moveTo(205, 85);
            ctx.quadraticCurveTo(215, 70, 225, 80);
            ctx.quadraticCurveTo(235, 90, 250, 75);
            ctx.stroke();
            
            return canvas.toDataURL('image/png');
        };

        const sampleSignature = createSignature();

        const demoSubmissions = [
            // Approved submission from 7 days ago
            {
                id: (Date.now() - 604800000).toString(),
                worker: 'John Smith (EMP-1001)',
                timestamp: new Date(Date.now() - 604800000).toISOString(),
                checkType: 'check-in',
                ppePhotos: {
                    'hard-hat': {
                        side: createSampleImage('#FFD700'),
                        top: createSampleImage('#FFE44D'),
                        bottom: createSampleImage('#FFF199')
                    },
                    'safety-vest': {
                        side: createSampleImage('#FF6B00'),
                        top: createSampleImage('#FF8533'),
                        bottom: createSampleImage('#FF9F66')
                    },
                    'safety-glasses': {
                        side: createSampleImage('#2E86AB'),
                        top: createSampleImage('#4B9EBD'),
                        bottom: createSampleImage('#68B6CF')
                    }
                },
                finalPhoto: personPhoto,
                ppeItems: ['hard-hat', 'safety-vest', 'safety-glasses'],
                aiEnabled: true,
                aiResults: {
                    detected: ['hard-hat', 'safety-vest', 'safety-glasses'],
                    confidence: { 'hard-hat': 98, 'safety-vest': 96, 'safety-glasses': 93 },
                    overall: 96
                },
                notes: 'Weekly safety inspection',
                acknowledged: true,
                acknowledgedAt: new Date(Date.now() - 604800000).toISOString(),
                signature: sampleSignature,
                status: 'approved',
                supervisorNotes: 'Excellent compliance - all PPE visible and properly worn',
                reviewedBy: 'Sarah Johnson',
                reviewedAt: new Date(Date.now() - 604200000).toISOString()
            },
            // Approved submission from 3 days ago
            {
                id: (Date.now() - 259200000).toString(),
                worker: 'Sarah Martinez (EMP-1004)',
                timestamp: new Date(Date.now() - 259200000).toISOString(),
                checkType: 'check-out',
                ppePhotos: {
                    'hard-hat': {
                        side: createSampleImage('#FFD700'),
                        top: createSampleImage('#FFE44D'),
                        bottom: createSampleImage('#FFF199')
                    },
                    'safety-vest': {
                        side: createSampleImage('#FF6B00'),
                        top: createSampleImage('#FF8533'),
                        bottom: createSampleImage('#FF9F66')
                    },
                    'safety-glasses': {
                        side: createSampleImage('#2E86AB'),
                        top: createSampleImage('#4B9EBD'),
                        bottom: createSampleImage('#68B6CF')
                    }
                },
                finalPhoto: personPhoto,
                ppeItems: ['hard-hat', 'safety-vest', 'safety-glasses'],
                aiEnabled: true,
                aiResults: {
                    detected: ['hard-hat', 'safety-vest', 'safety-glasses'],
                    confidence: { 'hard-hat': 94, 'safety-vest': 91, 'safety-glasses': 89 },
                    overall: 91
                },
                notes: 'Routine morning check',
                status: 'approved',
                supervisorNotes: 'Approved - good visibility of all equipment',
                reviewedBy: 'Sarah Johnson',
                reviewedAt: new Date(Date.now() - 258900000).toISOString()
            },
            // Recent approved submission
            {
                id: (Date.now() - 7200000).toString(),
                worker: 'David Lee (EMP-1005)',
                timestamp: new Date(Date.now() - 7200000).toISOString(),
                ppePhotos: {
                    'hard-hat': {
                        side: createSampleImage('#FF6B6B'),
                        top: createSampleImage('#FF8E8E'),
                        bottom: createSampleImage('#FFA5A5')
                    },
                    'safety-vest': {
                        side: createSampleImage('#4ECDC4'),
                        top: createSampleImage('#6DD5CD'),
                        bottom: createSampleImage('#8DDDD5')
                    },
                    'safety-glasses': {
                        side: createSampleImage('#95E1D3'),
                        top: createSampleImage('#A8E6D9'),
                        bottom: createSampleImage('#BBEBDF')
                    }
                },
                finalPhoto: personPhoto,
                ppeItems: ['hard-hat', 'safety-vest', 'safety-glasses'],
                aiEnabled: true,
                aiResults: {
                    detected: ['hard-hat', 'safety-vest', 'safety-glasses'],
                    confidence: { 'hard-hat': 95, 'safety-vest': 92, 'safety-glasses': 88 },
                    overall: 92
                },
                notes: 'Morning shift check-in',
                status: 'approved',
                supervisorNotes: 'All equipment verified and in good condition',
                reviewedBy: 'Sarah Johnson',
                reviewedAt: new Date(Date.now() - 5400000).toISOString()
            },
            {
                id: (Date.now() - 3600000).toString(),
                worker: 'Mike Davis (EMP-1002)',
                timestamp: new Date(Date.now() - 3600000).toISOString(),
                ppePhotos: {
                    'hard-hat': {
                        side: createSampleImage('#F38181'),
                        top: createSampleImage('#F59999'),
                        bottom: createSampleImage('#F7B1B1')
                    },
                    'safety-vest': {
                        side: createSampleImage('#AA96DA'),
                        top: createSampleImage('#B8A5E0'),
                        bottom: createSampleImage('#C6B4E6')
                    },
                    'safety-glasses': {
                        side: createSampleImage('#FCBAD3'),
                        top: createSampleImage('#FDC7DB'),
                        bottom: createSampleImage('#FED4E3')
                    }
                },
                finalPhoto: personPhoto,
                ppeItems: ['hard-hat', 'safety-vest', 'safety-glasses'],
                aiEnabled: true,
                aiResults: {
                    detected: ['hard-hat', 'safety-vest'],
                    confidence: { 'hard-hat': 89, 'safety-vest': 85 },
                    overall: 67
                },
                notes: 'Afternoon shift',
                status: 'denied',
                supervisorNotes: 'Safety glasses not clearly visible in final photo. Please resubmit.',
                reviewedBy: 'Sarah Johnson',
                reviewedAt: new Date(Date.now() - 1800000).toISOString()
            },
            {
                id: (Date.now() - 1800000).toString(),
                worker: 'Emily Chen (EMP-1003)',
                timestamp: new Date(Date.now() - 1800000).toISOString(),
                ppePhotos: {
                    'hard-hat': {
                        side: createSampleImage('#FFB6B9'),
                        top: createSampleImage('#FFC3C6'),
                        bottom: createSampleImage('#FFD0D3')
                    },
                    'safety-vest': {
                        side: createSampleImage('#FAE3D9'),
                        top: createSampleImage('#FBE9E1'),
                        bottom: createSampleImage('#FCEFE9')
                    },
                    'safety-glasses': {
                        side: createSampleImage('#BBDED6'),
                        top: createSampleImage('#C7E4DD'),
                        bottom: createSampleImage('#D3EAE4')
                    }
                },
                finalPhoto: personPhoto,
                ppeItems: ['hard-hat', 'safety-vest', 'safety-glasses'],
                aiEnabled: true,
                aiResults: {
                    detected: ['hard-hat', 'safety-vest', 'safety-glasses'],
                    confidence: { 'hard-hat': 97, 'safety-vest': 94, 'safety-glasses': 91 },
                    overall: 94
                },
                notes: '',
                status: 'pending',
                supervisorNotes: '',
                reviewedBy: null,
                reviewedAt: null
            },
            {
                id: (Date.now() - 900000).toString(),
                worker: 'David Martinez (EMP-1006)',
                timestamp: new Date(Date.now() - 900000).toISOString(),
                ppePhotos: {
                    'hard-hat': {
                        side: createSampleImage('#C7CEEA'),
                        top: createSampleImage('#D0D6ED'),
                        bottom: createSampleImage('#D9DEF0')
                    },
                    'safety-vest': {
                        side: createSampleImage('#FFDAC1'),
                        top: createSampleImage('#FFE1CC'),
                        bottom: createSampleImage('#FFE8D7')
                    },
                    'safety-glasses': {
                        side: createSampleImage('#E2F0CB'),
                        top: createSampleImage('#E8F3D5'),
                        bottom: createSampleImage('#EEF6DF')
                    }
                },
                finalPhoto: personPhoto,
                ppeItems: ['hard-hat', 'safety-vest', 'safety-glasses'],
                aiEnabled: false,
                aiResults: null,
                notes: 'Equipment inspection before high-risk task',
                status: 'pending',
                supervisorNotes: '',
                reviewedBy: null,
                reviewedAt: null
            },
            // Example: Complete day with check-in AND check-out - Today (Dec 28, 2025)
            {
                id: `checkin-today-${Date.now()}`,
                worker: 'John Smith (EMP-1001)',
                timestamp: new Date(Date.now() - 28800000).toISOString(),
                checkType: 'check-in',
                ppePhotos: {
                    'hard-hat': {
                        side: createSampleImage('#FFD700'),
                        top: createSampleImage('#FFE44D'),
                        bottom: createSampleImage('#FFF199')
                    },
                    'safety-vest': {
                        side: createSampleImage('#FF6B00'),
                        top: createSampleImage('#FF8533'),
                        bottom: createSampleImage('#FF9F66')
                    },
                    'safety-glasses': {
                        side: createSampleImage('#2E86AB'),
                        top: createSampleImage('#4B9EBD'),
                        bottom: createSampleImage('#68B6CF')
                    }
                },
                finalPhoto: personPhoto,
                ppeItems: ['hard-hat', 'safety-vest', 'safety-glasses'],
                aiEnabled: true,
                aiResults: {
                    detected: ['hard-hat', 'safety-vest', 'safety-glasses'],
                    confidence: { 'hard-hat': 96, 'safety-vest': 94, 'safety-glasses': 92 },
                    overall: 94
                },
                notes: 'Morning check-in',
                acknowledged: true,
                acknowledgedAt: new Date(Date.now() - 28800000).toISOString(),
                signature: sampleSignature,
                status: 'approved',
                supervisorNotes: 'All equipment verified and in good condition.',
                reviewedBy: 'Sarah Johnson',
                reviewedAt: new Date(Date.now() - 21600000).toISOString()
            },
            // Matching check-out for today - complete pair (Dec 28, 2025)
            {
                id: `checkout-today-${Date.now()}`,
                worker: 'John Smith (EMP-1001)',
                timestamp: new Date(Date.now() - 3600000).toISOString(),
                checkType: 'check-out',
                ppePhotos: {
                    'hard-hat': {
                        side: createSampleImage('#FFD700'),
                        top: createSampleImage('#FFE44D'),
                        bottom: createSampleImage('#FFF199')
                    },
                    'safety-vest': {
                        side: createSampleImage('#FF6B00'),
                        top: createSampleImage('#FF8533'),
                        bottom: createSampleImage('#FF9F66')
                    },
                    'safety-glasses': {
                        side: createSampleImage('#2E86AB'),
                        top: createSampleImage('#4B9EBD'),
                        bottom: createSampleImage('#68B6CF')
                    }
                },
                finalPhoto: personPhoto,
                ppeItems: ['hard-hat', 'safety-vest', 'safety-glasses'],
                aiEnabled: true,
                aiResults: {
                    detected: ['hard-hat', 'safety-vest', 'safety-glasses'],
                    confidence: { 'hard-hat': 95, 'safety-vest': 93, 'safety-glasses': 91 },
                    overall: 93
                },
                notes: 'End of shift check-out',
                acknowledged: true,
                acknowledgedAt: new Date(Date.now() - 3600000).toISOString(),
                signature: sampleSignature,
                status: 'approved',
                supervisorNotes: 'Shift completed successfully - all PPE properly maintained.',
                reviewedBy: 'Sarah Johnson',
                reviewedAt: new Date(Date.now() - 1800000).toISOString()
            },
            // Paired: Check-out (matching previous check-in) - 2 days ago
            {
                id: (Date.now() - 201600000).toString(),
                worker: 'John Smith (EMP-1001)',
                timestamp: new Date(Date.now() - 172800000).toISOString(),
                checkType: 'check-out',
                ppePhotos: {
                    'hard-hat': {
                        side: createSampleImage('#FFD700'),
                        top: createSampleImage('#FFE44D'),
                        bottom: createSampleImage('#FFF199')
                    },
                    'safety-vest': {
                        side: createSampleImage('#FF6B00'),
                        top: createSampleImage('#FF8533'),
                        bottom: createSampleImage('#FF9F66')
                    },
                    'safety-glasses': {
                        side: createSampleImage('#2E86AB'),
                        top: createSampleImage('#4B9EBD'),
                        bottom: createSampleImage('#68B6CF')
                    }
                },
                finalPhoto: personPhoto,
                ppeItems: ['hard-hat', 'safety-vest', 'safety-glasses'],
                aiEnabled: true,
                aiResults: {
                    detected: ['hard-hat', 'safety-vest', 'safety-glasses'],
                    confidence: { 'hard-hat': 95, 'safety-vest': 93, 'safety-glasses': 90 },
                    overall: 93
                },
                notes: 'End of shift check-out',
                acknowledged: true,
                acknowledgedAt: new Date(Date.now() - 172800000).toISOString(),
                signature: sampleSignature,
                status: 'approved',
                supervisorNotes: 'Approved',
                reviewedBy: 'Sarah Johnson',
                reviewedAt: new Date(Date.now() - 172000000).toISOString()
            },
            // STRIKE 1: Denied PPE submission - 5 days ago (only 2 of 3 PPE items detected)
            {
                id: `denied-${Date.now() - 432000000}`,
                worker: 'John Smith (EMP-1001)',
                timestamp: new Date(Date.now() - 432000000).toISOString(),
                checkType: 'check-in',
                ppePhotos: {
                    'hard-hat': {
                        side: createSampleImage('#FFD700'),
                        top: createSampleImage('#FFE44D'),
                        bottom: createSampleImage('#FFF199')
                    },
                    'safety-vest': {
                        side: createSampleImage('#FF6B00'),
                        top: createSampleImage('#FF8533'),
                        bottom: createSampleImage('#FF9F66')
                    },
                    'safety-glasses': {
                        side: createSampleImage('#2E86AB'),
                        top: createSampleImage('#4B9EBD'),
                        bottom: createSampleImage('#68B6CF')
                    }
                },
                finalPhoto: personPhoto,
                ppeItems: ['hard-hat', 'safety-vest', 'safety-glasses'],
                aiEnabled: true,
                aiResults: {
                    detected: ['hard-hat', 'safety-vest'],
                    confidence: { 'hard-hat': 91, 'safety-vest': 88, 'safety-glasses': 0 },
                    overall: 60
                },
                notes: 'Morning check-in',
                acknowledged: true,
                acknowledgedAt: new Date(Date.now() - 432000000).toISOString(),
                signature: sampleSignature,
                status: 'denied',
                supervisorNotes: 'Safety glasses not detected in submission. Please ensure all PPE is clearly visible.',
                reviewedBy: 'Sarah Johnson',
                reviewedAt: new Date(Date.now() - 431700000).toISOString()
            },
            // STRIKE 2: Missing check-out - 4 days ago (check-in only, no check-out)
            {
                id: `checkin-missing-checkout-${Date.now() - 345600000}`,
                worker: 'John Smith (EMP-1001)',
                timestamp: new Date(Date.now() - 345600000).toISOString(),
                checkType: 'check-in',
                ppePhotos: {
                    'hard-hat': {
                        side: createSampleImage('#FFD700'),
                        top: createSampleImage('#FFE44D'),
                        bottom: createSampleImage('#FFF199')
                    },
                    'safety-vest': {
                        side: createSampleImage('#FF6B00'),
                        top: createSampleImage('#FF8533'),
                        bottom: createSampleImage('#FF9F66')
                    },
                    'safety-glasses': {
                        side: createSampleImage('#2E86AB'),
                        top: createSampleImage('#4B9EBD'),
                        bottom: createSampleImage('#68B6CF')
                    }
                },
                finalPhoto: personPhoto,
                ppeItems: ['hard-hat', 'safety-vest', 'safety-glasses'],
                aiEnabled: true,
                aiResults: {
                    detected: ['hard-hat', 'safety-vest', 'safety-glasses'],
                    confidence: { 'hard-hat': 95, 'safety-vest': 92, 'safety-glasses': 89 },
                    overall: 92
                },
                notes: 'Morning start',
                acknowledged: true,
                acknowledgedAt: new Date(Date.now() - 345600000).toISOString(),
                signature: sampleSignature,
                status: 'approved',
                supervisorNotes: 'Approved - but no check-out recorded',
                reviewedBy: 'Sarah Johnson',
                reviewedAt: new Date(Date.now() - 345000000).toISOString()
            },
            // STRIKE 3: Missing check-in - 3 days ago (check-out only, no check-in)
            {
                id: `checkout-missing-checkin-${Date.now() - 259200000}`,
                worker: 'John Smith (EMP-1001)',
                timestamp: new Date(Date.now() - 259200000).toISOString(),
                checkType: 'check-out',
                ppePhotos: {
                    'hard-hat': {
                        side: createSampleImage('#FFD700'),
                        top: createSampleImage('#FFE44D'),
                        bottom: createSampleImage('#FFF199')
                    },
                    'safety-vest': {
                        side: createSampleImage('#FF6B00'),
                        top: createSampleImage('#FF8533'),
                        bottom: createSampleImage('#FF9F66')
                    },
                    'safety-glasses': {
                        side: createSampleImage('#2E86AB'),
                        top: createSampleImage('#4B9EBD'),
                        bottom: createSampleImage('#68B6CF')
                    }
                },
                finalPhoto: personPhoto,
                ppeItems: ['hard-hat', 'safety-vest', 'safety-glasses'],
                aiEnabled: true,
                aiResults: {
                    detected: ['hard-hat', 'safety-vest', 'safety-glasses'],
                    confidence: { 'hard-hat': 93, 'safety-vest': 90, 'safety-glasses': 87 },
                    overall: 90
                },
                notes: 'End of shift',
                acknowledged: true,
                acknowledgedAt: new Date(Date.now() - 259200000).toISOString(),
                signature: sampleSignature,
                status: 'approved',
                supervisorNotes: 'Approved - but no check-in recorded',
                reviewedBy: 'Sarah Johnson',
                reviewedAt: new Date(Date.now() - 258900000).toISOString()
            },
            // System-flagged: Missing check-in AND check-out - 3 days ago
            {
                id: 'SYSTEM-FLAG-' + (Date.now() - 259200000).toString(),
                worker: 'Mike Davis (EMP-1002)',
                timestamp: new Date(Date.now() - 259200000).toISOString(),
                checkType: 'missing',
                ppePhotos: {},
                finalPhoto: null,
                ppeItems: [],
                aiEnabled: false,
                aiResults: null,
                notes: '',
                acknowledged: false,
                acknowledgedAt: null,
                status: 'flagged',
                supervisorNotes: 'SYSTEM ALERT: No check-in or check-out recorded for this scheduled workday. Employee was scheduled to work but no PPE compliance submissions were made.',
                reviewedBy: 'System',
                reviewedAt: new Date(Date.now() - 259200000 + 3600000).toISOString(),
                systemFlag: true,
                flagReason: 'No check-in/check-out recorded for scheduled workday'
            },
            // Example: Check-out WITHOUT check-in - 4 days ago
            {
                id: (Date.now() - 345600000).toString(),
                worker: 'David Martinez (EMP-1006)',
                timestamp: new Date(Date.now() - 345600000).toISOString(),
                checkType: 'check-out',
                ppePhotos: {
                    'hard-hat': {
                        side: createSampleImage('#C7CEEA'),
                        top: createSampleImage('#D0D6ED'),
                        bottom: createSampleImage('#D9DEF0')
                    },
                    'safety-vest': {
                        side: createSampleImage('#FFDAC1'),
                        top: createSampleImage('#FFE1CC'),
                        bottom: createSampleImage('#FFE8D7')
                    },
                    'safety-glasses': {
                        side: createSampleImage('#E2F0CB'),
                        top: createSampleImage('#E8F3D5'),
                        bottom: createSampleImage('#EEF6DF')
                    }
                },
                finalPhoto: personPhoto,
                ppeItems: ['hard-hat', 'safety-vest', 'safety-glasses'],
                aiEnabled: true,
                aiResults: {
                    detected: ['hard-hat', 'safety-vest', 'safety-glasses'],
                    confidence: { 'hard-hat': 93, 'safety-vest': 89, 'safety-glasses': 87 },
                    overall: 90
                },
                notes: 'End of day check-out',
                acknowledged: true,
                acknowledgedAt: new Date(Date.now() - 345600000).toISOString(),
                status: 'approved',
                supervisorNotes: 'Approved',
                reviewedBy: 'Sarah Johnson',
                reviewedAt: new Date(Date.now() - 345000000).toISOString()
            },
            // Additional denied submission for strikes (Strike 2)
            {
                id: (Date.now() - 432000000).toString(),
                worker: 'Mike Davis (EMP-1002)',
                timestamp: new Date(Date.now() - 432000000).toISOString(),
                checkType: 'check-in',
                ppePhotos: {
                    'hard-hat': {
                        side: createSampleImage('#F38181'),
                        top: createSampleImage('#F59999'),
                        bottom: createSampleImage('#F7B1B1')
                    },
                    'safety-vest': {
                        side: createSampleImage('#AA96DA'),
                        top: createSampleImage('#B8A5E0'),
                        bottom: createSampleImage('#C6B4E6')
                    },
                    'safety-glasses': {
                        side: createSampleImage('#FCBAD3'),
                        top: createSampleImage('#FDC7DB'),
                        bottom: createSampleImage('#FED4E3')
                    }
                },
                finalPhoto: personPhoto,
                ppeItems: ['hard-hat', 'safety-vest', 'safety-glasses'],
                aiEnabled: true,
                aiResults: {
                    detected: ['hard-hat'],
                    confidence: { 'hard-hat': 85 },
                    overall: 42
                },
                notes: '',
                acknowledged: true,
                acknowledgedAt: new Date(Date.now() - 432000000).toISOString(),
                status: 'denied',
                supervisorNotes: 'Safety vest and glasses not detected. Please ensure all PPE is visible.',
                reviewedBy: 'Sarah Johnson',
                reviewedAt: new Date(Date.now() - 431000000).toISOString()
            },
            // Additional denied submission for strikes (Strike 3)
            {
                id: (Date.now() - 518400000).toString(),
                worker: 'Mike Davis (EMP-1002)',
                timestamp: new Date(Date.now() - 518400000).toISOString(),
                checkType: 'check-in',
                ppePhotos: {
                    'hard-hat': {
                        side: createSampleImage('#FFB6B9'),
                        top: createSampleImage('#FFC3C6'),
                        bottom: createSampleImage('#FFD0D3')
                    },
                    'safety-vest': {
                        side: createSampleImage('#FAE3D9'),
                        top: createSampleImage('#FBE9E1'),
                        bottom: createSampleImage('#FCEFE9')
                    },
                    'safety-glasses': {
                        side: createSampleImage('#BBDED6'),
                        top: createSampleImage('#C7E4DD'),
                        bottom: createSampleImage('#D3EAE4')
                    }
                },
                finalPhoto: personPhoto,
                ppeItems: ['hard-hat', 'safety-vest', 'safety-glasses'],
                aiEnabled: true,
                aiResults: {
                    detected: ['safety-vest'],
                    confidence: { 'safety-vest': 78 },
                    overall: 39
                },
                notes: '',
                acknowledged: true,
                acknowledgedAt: new Date(Date.now() - 518400000).toISOString(),
                status: 'denied',
                supervisorNotes: 'Hard hat and safety glasses missing from detection. Resubmit with all equipment clearly visible.',
                reviewedBy: 'Sarah Johnson',
                reviewedAt: new Date(Date.now() - 517400000).toISOString()
            }
        ];

        // Save demo data
        this.submissions = demoSubmissions;
        this.saveSubmissions();

        // Create audit log entries
        const auditLogs = [
            {
                id: (Date.now() - 7200000).toString(),
                timestamp: new Date(Date.now() - 7200000).toISOString(),
                action: 'SUBMIT',
                user: 'John Smith',
                role: 'worker',
                submissionId: demoSubmissions[0].id,
                worker: 'John Smith',
                status: 'pending',
                ppeItems: demoSubmissions[0].ppeItems,
                aiEnabled: true,
                aiCompliance: 92,
                notes: 'Morning shift check-in'
            },
            {
                id: (Date.now() - 5400000).toString(),
                timestamp: new Date(Date.now() - 5400000).toISOString(),
                action: 'APPROVE',
                user: 'Sarah Johnson',
                role: 'supervisor',
                submissionId: demoSubmissions[0].id,
                worker: 'John Smith',
                status: 'approved',
                ppeItems: demoSubmissions[0].ppeItems,
                aiEnabled: true,
                aiCompliance: 92,
                notes: 'All equipment verified and in good condition'
            },
            {
                id: (Date.now() - 3600000).toString(),
                timestamp: new Date(Date.now() - 3600000).toISOString(),
                action: 'SUBMIT',
                user: 'Mike Davis',
                role: 'worker',
                submissionId: demoSubmissions[1].id,
                worker: 'Mike Davis',
                status: 'pending',
                ppeItems: demoSubmissions[1].ppeItems,
                aiEnabled: true,
                aiCompliance: 67,
                notes: 'Afternoon shift'
            },
            {
                id: (Date.now() - 1800000).toString(),
                timestamp: new Date(Date.now() - 1800000).toISOString(),
                action: 'DENY',
                user: 'Sarah Johnson',
                role: 'supervisor',
                submissionId: demoSubmissions[1].id,
                worker: 'Mike Davis',
                status: 'denied',
                ppeItems: demoSubmissions[1].ppeItems,
                aiEnabled: true,
                aiCompliance: 67,
                notes: 'Safety glasses not clearly visible in final photo. Please resubmit.'
            },
            {
                id: 'SYSTEM-AUDIT-' + (Date.now() - 259200000).toString(),
                timestamp: new Date(Date.now() - 259200000 + 3600000).toISOString(),
                action: 'SYSTEM_FLAG',
                user: 'System',
                role: 'system',
                submissionId: 'SYSTEM-FLAG-' + (Date.now() - 259200000).toString(),
                worker: 'Mike Davis',
                status: 'flagged',
                ppeItems: [],
                aiEnabled: false,
                aiCompliance: null,
                notes: 'AUTOMATED ALERT: No check-in or check-out recorded for scheduled workday. System flagged missing compliance submission.',
                flagReason: 'Missing check-in/check-out for scheduled workday'
            }
        ];

        localStorage.setItem('snapSafeAuditLogs', JSON.stringify(auditLogs));

        // Set required PPE
        const requiredPPE = ['hard-hat', 'safety-vest', 'safety-glasses', 'full-ppe-photo'];
        localStorage.setItem('snapSafeRequiredPPE', JSON.stringify(requiredPPE));
        localStorage.setItem('snapSafeAIEnabled', JSON.stringify(true));
        this.requiredPPE = requiredPPE;
    }

    handleLogout() {
        localStorage.removeItem('snapSafeSession');
        this.currentUser = null;
        this.currentUserName = null;
        this.currentUserId = null;
        this.currentRole = null;
        this.currentImageData = null;
        
        this.showScreen('loginScreen');
        this.showToast('Logged out successfully', 'success');
    }

    // ==================== WORKER SCREEN ====================
    setupWorkerScreen() {
        const logoutBtn = document.getElementById('logoutBtn');
        const cameraInput = document.getElementById('cameraInput');
        const submitBtn = document.getElementById('submitBtn');
        const takeFinalPhotoBtn = document.getElementById('takeFinalPhotoBtn');
        const acknowledgementCheckbox = document.getElementById('acknowledgementCheckbox');

        // Load custom acknowledgement text
        const acknowledgementTextSpan = document.querySelector('.acknowledgement-text strong');
        if (acknowledgementTextSpan) {
            acknowledgementTextSpan.textContent = this.getAcknowledgementText();
        }

        if (logoutBtn) logoutBtn.addEventListener('click', () => this.handleLogout());
        
        if (takeFinalPhotoBtn) {
            takeFinalPhotoBtn.addEventListener('click', () => {
                this.currentPhotoTarget = 'final';
                this.openCameraModal('final', 'worker');
            });
        }

        if (acknowledgementCheckbox) {
            acknowledgementCheckbox.addEventListener('change', () => {
                this.updateSubmitButton();
            });
        }
        
        if (submitBtn) submitBtn.addEventListener('click', () => this.handleSubmit());
        
        // Setup signature canvas when worker screen is initialized
        this.setupSignature();
    }

    updateSubmitButton() {
        const submitBtn = document.getElementById('submitBtn');
        if (!submitBtn) return;

        // Check if all PPE photos are captured
        let allPPEComplete = true;
        for (const item of this.requiredPPE) {
            if (!this.currentPPEPhotos[item]) {
                allPPEComplete = false;
                break;
            }
            const photos = this.currentPPEPhotos[item];
            if (item === 'full-ppe-photo') {
                if (!photos.full) {
                    allPPEComplete = false;
                    break;
                }
            } else {
                if (!photos.side || !photos.top || !photos.bottom) {
                    allPPEComplete = false;
                    break;
                }
            }
        }

        const acknowledgementCheckbox = document.getElementById('acknowledgementCheckbox');
        const hasAcknowledgement = acknowledgementCheckbox ? acknowledgementCheckbox.checked : false;
        const hasSignature = this.signatureData && this.signatureData !== 'started';

        // Enable button only if: all PPE photos captured + acknowledgement checked + signature provided
        submitBtn.disabled = !(allPPEComplete && hasAcknowledgement && hasSignature);
        
        console.log('Submit button state:', {
            allPPEComplete,
            hasAcknowledgement,
            hasSignature,
            disabled: submitBtn.disabled
        });
    }

    loadPPEPhotoWorkflow() {
        const section = document.getElementById('ppePhotoSection');
        const required = this.requiredPPE;
        
        // Update AI status display
        const aiEnabled = this.getAIDetectionSetting();
        const aiStatusText = document.getElementById('aiStatusText');
        if (aiStatusText) {
            if (aiEnabled) {
                aiStatusText.innerHTML = '<strong>AI Detection:</strong> Enabled - Your photos will be automatically verified';
                aiStatusText.style.color = '#003366';
            } else {
                aiStatusText.innerHTML = '<strong>AI Detection:</strong> Disabled - Manual review only';
                aiStatusText.style.color = '#003366';
            }
        }
        
        if (required.length === 0) {
            section.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 40px;">No PPE items required. Contact your administrator.</p>';
            return;
        }

        this.currentPPEPhotos = {};
        required.forEach(item => {
            if (item === 'full-ppe-photo') {
                this.currentPPEPhotos[item] = { full: null };
            } else {
                this.currentPPEPhotos[item] = { side: null, top: null, bottom: null };
            }
        });

        section.innerHTML = required.map(item => {
            // Special handling for full PPE photo - only 1 view
            if (item === 'full-ppe-photo') {
                return `
                    <div class="ppe-item-card" id="card-${item}">
                        <div class="ppe-item-header">
                            <span class="ppe-item-title">${this.formatPPEItem(item)}</span>
                            <span class="ppe-item-status status-incomplete" id="status-${item}">0/1 Photos</span>
                        </div>
                        <p style="color: var(--text-secondary); margin-bottom: 12px; font-size: 13px; text-align: center;">Upload a picture of yourself with the required PPE.</p>
                        <div class="photo-views" style="grid-template-columns: 1fr;">
                            <div class="photo-view">
                                <div class="photo-placeholder" data-view="full" onclick="app.capturePhoto('${item}', 'full')" style="margin: 0 auto; max-width: 300px;">
                                    <svg viewBox="0 0 24 24" fill="#ccc">
                                        <path d="M20 4h-3.17L15 2H9L7.17 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V6a2 2 0 00-2-2z"/>
                                    </svg>
                                    <span style="font-size: 11px; color: var(--text-secondary);">Tap</span>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            }
            
            // Standard 3-view layout for other PPE items
            return `
            <div class="ppe-item-card" id="card-${item}">
                <div class="ppe-item-header">
                    <span class="ppe-item-title">${this.formatPPEItem(item)}</span>
                    <span class="ppe-item-status status-incomplete" id="status-${item}">0/3 Photos</span>
                </div>
                <div class="photo-views">
                    <div class="photo-view">
                        <span class="photo-view-label">Side View</span>
                        <div class="photo-placeholder" data-view="side" onclick="app.capturePhoto('${item}', 'side')">
                            <svg viewBox="0 0 24 24" fill="#ccc">
                                <path d="M20 4h-3.17L15 2H9L7.17 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V6a2 2 0 00-2-2z"/>
                            </svg>
                            <span style="font-size: 11px; color: var(--text-secondary);">Tap</span>
                        </div>
                    </div>
                    <div class="photo-view">
                        <span class="photo-view-label">Top View</span>
                        <div class="photo-placeholder" data-view="top" onclick="app.capturePhoto('${item}', 'top')">
                            <svg viewBox="0 0 24 24" fill="#ccc">
                                <path d="M20 4h-3.17L15 2H9L7.17 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V6a2 2 0 00-2-2z"/>
                            </svg>
                            <span style="font-size: 11px; color: var(--text-secondary);">Tap</span>
                        </div>
                    </div>
                    <div class="photo-view">
                        <span class="photo-view-label">Bottom View</span>
                        <div class="photo-placeholder" data-view="bottom" onclick="app.capturePhoto('${item}', 'bottom')">
                            <svg viewBox="0 0 24 24" fill="#ccc">
                                <path d="M20 4h-3.17L15 2H9L7.17 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V6a2 2 0 00-2-2z"/>
                            </svg>
                            <span style="font-size: 11px; color: var(--text-secondary);">Tap</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
        }).join('');

        this.updateWorkflowProgress();
    }

    capturePhoto(ppeItem, view) {
        this.currentPhotoTarget = { item: ppeItem, view: view };
        this.openCameraModal(ppeItem, view);
    }

    async openCameraModal(ppeItem, view) {
        const modal = document.getElementById('cameraModal');
        const video = document.getElementById('cameraStream');
        const itemNameEl = document.getElementById('cameraItemName');
        const captureBtn = document.getElementById('captureBtn');
        const cancelBtn = document.getElementById('cancelCameraBtn');
        
        // Set instruction text
        const itemName = ppeItem === 'full-ppe-photo' ? 'Full PPE Photo' : ppeItem.replace(/-/g, ' ').toUpperCase();
        const viewText = view === 'full' ? '' : ` (${view} view)`;
        itemNameEl.textContent = `${itemName}${viewText}`;
        
        // Show modal
        modal.style.display = 'block';
        
        try {
            // Request camera access - prefer back camera on mobile
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: 'environment', // Use back camera on mobile
                    width: { ideal: 1920 },
                    height: { ideal: 1080 }
                },
                audio: false
            });
            
            video.srcObject = stream;
            this.currentCameraStream = stream;
            
            // Capture button handler
            const captureHandler = () => {
                this.captureCameraImage(video);
                this.closeCameraModal();
            };
            
            // Cancel button handler
            const cancelHandler = () => {
                this.closeCameraModal();
            };
            
            // Remove old listeners and add new ones
            const newCaptureBtn = captureBtn.cloneNode(true);
            const newCancelBtn = cancelBtn.cloneNode(true);
            captureBtn.parentNode.replaceChild(newCaptureBtn, captureBtn);
            cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);
            
            newCaptureBtn.addEventListener('click', captureHandler);
            newCancelBtn.addEventListener('click', cancelHandler);
            
        } catch (error) {
            console.error('Camera access error:', error);
            this.showToast('Camera access denied. Please allow camera access.', 'error');
            this.closeCameraModal();
            
            // Fallback to file input
            document.getElementById('cameraInput').click();
        }
    }

    captureCameraImage(video) {
        // Create canvas to capture frame with optimized size for AI
        const canvas = document.createElement('canvas');
        
        // Resize to max 800px width for AI processing and storage efficiency
        const maxWidth = 800;
        const scale = Math.min(1, maxWidth / video.videoWidth);
        canvas.width = video.videoWidth * scale;
        canvas.height = video.videoHeight * scale;
        
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Convert to base64 with 50% quality - optimal for AI processing
        const imageData = canvas.toDataURL('image/jpeg', 0.5);
        
        // Process the captured image
        if (this.currentPhotoTarget && typeof this.currentPhotoTarget === 'object' && this.currentPhotoTarget.item) {
            const { item, view } = this.currentPhotoTarget;
            
            // Ensure the photos object exists
            if (!this.currentPPEPhotos[item]) {
                console.error('PPE item not initialized:', item);
                return;
            }
            
            this.currentPPEPhotos[item][view] = imageData;
            
            // Update the placeholder with the image
            const card = document.getElementById(`card-${item}`);
            
            if (!card) {
                console.error('Card not found for item:', item);
                this.showToast('Error updating preview', 'error');
                return;
            }
            
            if (item === 'full-ppe-photo') {
                const placeholder = card.querySelector('.photo-placeholder');
                if (!placeholder) {
                    console.error('Placeholder not found for full-ppe-photo');
                    this.showToast('Error: Photo placeholder not found', 'error');
                    return;
                }
                placeholder.classList.add('captured');
                placeholder.innerHTML = `<img src="${imageData}" alt="Full PPE Photo" style="width: 100%; height: 100%; object-fit: cover;">`;
                placeholder.onclick = () => this.capturePhoto(item, view);
                
                const status = document.getElementById(`status-${item}`);
                if (status) {
                    status.textContent = '✓ Photo captured';
                    status.style.color = '#4CAF50';
                } else {
                    console.warn('Status element not found for:', item);
                }
            } else {
                const placeholder = card.querySelector(`[data-view="${view}"]`);
                if (placeholder) {
                    placeholder.classList.add('captured');
                    placeholder.innerHTML = `<img src="${imageData}" alt="${item} ${view}" style="width: 100%; height: 100%; object-fit: cover;">`;
                    placeholder.onclick = () => this.capturePhoto(item, view);
                }
                
                const capturedCount = Object.keys(this.currentPPEPhotos[item]).filter(v => this.currentPPEPhotos[item][v]).length;
                const totalRequired = this.requiredPPE.find(p => p.id === item)?.requiredViews.length || 0;
                const status = document.getElementById(`status-${item}`);
                if (status) {
                    status.textContent = `${capturedCount}/${totalRequired} photos captured`;
                    status.style.color = capturedCount === totalRequired ? '#4CAF50' : '#666';
                }
            }
        }
        
        this.updateWorkflowProgress();
        this.updateSubmitButton();
        this.showToast('Photo captured!', 'success');
    }

    closeCameraModal() {
        const modal = document.getElementById('cameraModal');
        const video = document.getElementById('cameraStream');
        
        // Stop camera stream
        if (this.currentCameraStream) {
            this.currentCameraStream.getTracks().forEach(track => track.stop());
            this.currentCameraStream = null;
        }
        
        video.srcObject = null;
        modal.style.display = 'none';
    }

    handleImageSelect(event) {
        const file = event.target.files[0];
        if (!file) return;

        // Validate file type
        if (!file.type.startsWith('image/')) {
            this.showToast('Please select an image file', 'error');
            return;
        }

        // Validate file size (max 10MB)
        if (file.size > 10 * 1024 * 1024) {
            this.showToast('Image size must be less than 10MB', 'error');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const imageData = e.target.result;
            
            if (this.currentPhotoTarget === 'final') {
                // Final photo wearing all PPE
                this.finalPhoto = imageData;
                const preview = document.getElementById('finalImagePreview');
                preview.src = imageData;
                preview.style.display = 'block';
                document.getElementById('finalCameraPreview').style.display = 'none';
                this.updateWorkflowProgress();
            } else if (this.currentPhotoTarget && this.currentPhotoTarget.item) {
                // Individual PPE item photo
                const { item, view } = this.currentPhotoTarget;
                this.currentPPEPhotos[item][view] = imageData;
                
                // Update the placeholder with the image
                const card = document.getElementById(`card-${item}`);
                
                // Special handling for full-ppe-photo with single view
                if (item === 'full-ppe-photo') {
                    const placeholder = card.querySelector('.photo-placeholder');
                    placeholder.classList.add('captured');
                placeholder.innerHTML = `<img src="${imageData}" alt="Full PPE Photo" style="width: 100%; height: 100%; object-fit: cover;">`;
                    const status = document.getElementById(`status-${item}`);
                    status.textContent = '1/1 Photo';
                    status.classList.remove('status-incomplete');
                    status.classList.add('status-complete');
                    card.classList.add('completed');
                } else {
                    // Standard 3-view PPE items
                    const placeholder = card.querySelectorAll('.photo-placeholder')[['side', 'top', 'bottom'].indexOf(view)];
                    placeholder.classList.add('captured');
                    placeholder.innerHTML = `<img src="${imageData}" alt="${view} view">`;
                    placeholder.onclick = () => this.capturePhoto(item, view);
                    
                    // Update status
                    const count = Object.values(this.currentPPEPhotos[item]).filter(p => p !== null).length;
                    const status = document.getElementById(`status-${item}`);
                    status.textContent = `${count}/3 Photos`;
                    
                    if (count === 3) {
                        status.classList.remove('status-incomplete');
                        status.classList.add('status-complete');
                        card.classList.add('completed');
                    }
                }
                
                this.updateWorkflowProgress();
            }
            
            // Reset file input
            event.target.value = '';
        };
        reader.readAsDataURL(file);
    }

    updateWorkflowProgress() {
        const totalRequired = this.requiredPPE.length;
        
        if (totalRequired === 0) {
            return;
        }

        // Count completed PPE items
        let completedItems = 0;
        this.requiredPPE.forEach(item => {
            if (this.currentPPEPhotos[item]) {
                const photos = this.currentPPEPhotos[item];
                if (item === 'full-ppe-photo') {
                    // Full PPE photo only needs 1 photo
                    if (photos.full) {
                        completedItems++;
                    }
                } else {
                    // Other PPE items need 3 photos
                    if (photos.side && photos.top && photos.bottom) {
                        completedItems++;
                    }
                }
            }
        });

        const allPPEComplete = completedItems === totalRequired;

        // Update progress bar
        let progress = (completedItems / totalRequired) * 100;
        
        const progressBar = document.getElementById('workflowProgress');
        if (progressBar) {
            progressBar.style.width = progress + '%';
        }

        // Update progress text
        const progressText = document.getElementById('progressText');
        if (!progressText) return;
        
        if (!allPPEComplete) {
            progressText.textContent = `Photographing PPE: ${completedItems}/${totalRequired} items complete`;
        } else {
            progressText.textContent = 'Complete! Review and submit';
            // Show acknowledgement section when all photos are complete
            const acknowledgementSection = document.getElementById('acknowledgementSection');
            if (acknowledgementSection) acknowledgementSection.style.display = 'block';
        }

        // Enable/disable submit button based on PPE completion only
        const submitBtn = document.getElementById('submitBtn');
        if (submitBtn) {
            submitBtn.disabled = !allPPEComplete;
        }
    }

    async handleSubmit() {
        console.log('🚀 Submit button clicked');
        
        const checkType = document.getElementById('checkType')?.value || 'check-in';
        const notes = document.getElementById('notes')?.value?.trim() || '';
        const acknowledgement = document.getElementById('acknowledgementCheckbox')?.checked;
        const aiEnabled = this.getAIDetectionSetting();
        
        console.log('Form values:', { checkType, notes, acknowledgement, aiEnabled });
        console.log('Signature data:', this.signatureData);
        console.log('PPE Photos:', this.currentPPEPhotos);
        console.log('Final Photo:', this.finalPhoto ? 'Present' : 'Missing');

        if (!acknowledgement) {
            this.showToast('Please acknowledge the safety procedures', 'error');
            return;
        }

        if (!this.signatureData || this.signatureData === 'started') {
            this.showToast('Please provide your signature', 'error');
            return;
        }

        // Show upload progress
        this.showToast('Uploading images to cloud storage...', 'info');
        
        try {
            // Upload all PPE photos to Firebase Storage
            const uploadedPhotos = {};
            const timestamp = Date.now();
            const userId = window.firebaseService?.getCurrentUser()?.uid || 'anonymous';
            const companyId = this.currentUser?.companyId || 'default';
            
            for (const [item, views] of Object.entries(this.currentPPEPhotos)) {
                uploadedPhotos[item] = {};
                for (const [view, imageData] of Object.entries(views)) {
                    if (imageData) {
                        const path = `submissions/${companyId}/${userId}/${timestamp}/${item}_${view}.jpg`;
                        const result = await window.firebaseService.uploadPhotoFromBase64(imageData, path);
                        if (result.success) {
                            uploadedPhotos[item][view] = result.url;
                            console.log('✅ Uploaded:', path);
                        } else {
                            throw new Error(`Failed to upload ${item} ${view}`);
                        }
                    }
                }
            }
            
            // Upload signature
            let signatureUrl = null;
            if (this.signatureData && this.signatureData !== 'started') {
                const sigPath = `submissions/${companyId}/${userId}/${timestamp}/signature.png`;
                const sigResult = await window.firebaseService.uploadPhotoFromBase64(this.signatureData, sigPath);
                if (sigResult.success) {
                    signatureUrl = sigResult.url;
                    console.log('✅ Uploaded signature');
                }
            }

        const submission = {
            id: timestamp.toString(),
            worker: this.currentUser,
            timestamp: new Date().toISOString(),
            checkType: checkType,
            ppePhotos: uploadedPhotos, // Firebase Storage URLs
            ppeItems: this.requiredPPE,
            aiEnabled: aiEnabled,
            aiResults: aiEnabled ? await this.performAIDetection(this.requiredPPE) : null,
            notes: notes,
            acknowledged: true,
            acknowledgedAt: new Date().toISOString(),
            signature: signatureUrl, // Firebase Storage URL
            status: 'pending',
            supervisorNotes: '',
            reviewedBy: null,
            reviewedAt: null,
            companyId: this.currentUser?.companyId || 'default'
        };

        console.log('📝 Creating submission with Firebase URLs:', submission);

        // Save to Firestore
        const result = await window.firebaseService.createSubmission(submission);
        
        if (result.success) {
            // Also save to localStorage for offline access
            this.submissions.unshift(submission);
            this.saveSubmissions();
            
            this.showToast('PPE check submitted successfully!', 'success');

                
                // Reset form
                this.resetWorkerForm();
                this.loadWorkerHistory();
                
                // Log the submission
                this.logAuditEvent('SUBMIT', submission);
            } else {
                throw new Error(result.error || 'Failed to save submission');
            }
        } catch (error) {
            console.error('❌ Submission error:', error);
            this.showToast('Error submitting: ' + error.message, 'error');
            // Fallback: save to localStorage only
            const fallbackSubmission = {
                id: Date.now().toString(),
                worker: this.currentUser,
                timestamp: new Date().toISOString(),
                checkType: checkType,
                ppePhotos: this.currentPPEPhotos, // Keep base64 as fallback
                ppeItems: this.requiredPPE,
                notes: notes,
                status: 'pending-upload',
                error: error.message
            };
            this.submissions.unshift(fallbackSubmission);
            this.saveSubmissions();
        }
    }

    async performAIDetection(selectedItems) {
        // Simulate AI detection with realistic results
        await this.simulateDelay(1500);

        const detectionResults = {
            detected: [],
            confidence: {}
        };

        // Simulate detection for each PPE item with varying confidence
        const possibleItems = ['hard-hat', 'safety-vest', 'safety-glasses', 'gloves', 'safety-boots'];
        
        possibleItems.forEach(item => {
            // Higher chance of detection if item was selected
            const isSelected = selectedItems.includes(item);
            const detectionChance = isSelected ? 0.9 : 0.3;
            
            if (Math.random() < detectionChance) {
                detectionResults.detected.push(item);
                // Generate confidence score (higher if selected)
                const baseConfidence = isSelected ? 75 : 40;
                detectionResults.confidence[item] = Math.min(99, baseConfidence + Math.random() * 20);
            }
        });

        detectionResults.overall = this.calculateOverallCompliance(selectedItems, detectionResults.detected);
        
        return detectionResults;
    }

    calculateOverallCompliance(selected, detected) {
        if (selected.length === 0) return 0;
        
        const matchCount = selected.filter(item => detected.includes(item)).length;
        return Math.round((matchCount / selected.length) * 100);
    }

    simulateDelay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    resetWorkerForm() {
        this.currentPPEPhotos = {};
        this.finalPhoto = null;
        this.currentPhotoTarget = null;
        this.signatureData = null;
        
        document.getElementById('finalImagePreview').style.display = 'none';
        document.getElementById('finalCameraPreview').style.display = 'flex';
        document.getElementById('finalPhotoSection').style.display = 'none';
        document.getElementById('submitBtn').disabled = true;
        document.getElementById('notes').value = '';
        document.getElementById('cameraInput').value = '';
        document.getElementById('workflowProgress').style.width = '0%';
        document.getElementById('progressText').textContent = 'Step 1: Photograph each PPE item';
        
        const acknowledgementCheckbox = document.getElementById('acknowledgementCheckbox');
        if (acknowledgementCheckbox) acknowledgementCheckbox.checked = false;
        const acknowledgementSection = document.getElementById('acknowledgementSection');
        if (acknowledgementSection) acknowledgementSection.style.display = 'none';
        
        // Clear signature canvas
        const canvas = document.getElementById('signatureCanvas');
        if (canvas) {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        
        // Reload the workflow
        this.loadPPEPhotoWorkflow();
    }

    loadWorkerHistory() {
        const history = document.getElementById('workerHistory');
        // Match by full name display format "Name (ID: ID)" for logged in users
        const displayName = this.currentUserId ? `${this.currentUserName} (${this.currentUserId})` : this.currentUser;
        const userSubmissions = this.submissions.filter(s => s.worker === displayName || s.worker === this.currentUser);

        if (userSubmissions.length === 0) {
            history.innerHTML = '<p style="color: var(--text-secondary); text-align: center;">No submissions yet</p>';
            return;
        }

        // Sort by most recent first
        const sortedSubmissions = userSubmissions.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        // Group submissions by date
        const groupedByDate = {};
        sortedSubmissions.forEach(sub => {
            const date = new Date(sub.timestamp).toDateString();
            if (!groupedByDate[date]) {
                groupedByDate[date] = { checkIn: null, checkOut: null };
            }
            if (sub.checkType === 'check-in') {
                groupedByDate[date].checkIn = sub;
            } else if (sub.checkType === 'check-out') {
                groupedByDate[date].checkOut = sub;
            }
        });

        // Build strikes list with dates (oldest first for chronological numbering)
        const strikes = [];
        const dates = Object.keys(groupedByDate).sort((a, b) => new Date(a) - new Date(b)); // oldest first
        
        dates.forEach(date => {
            const { checkIn, checkOut } = groupedByDate[date];
            const isPastDate = new Date(date) < new Date(new Date().toDateString());
            
            // Check for denied submissions
            if (checkIn && checkIn.status === 'denied') {
                strikes.push({ date, type: 'denied-checkin', submission: checkIn });
            }
            if (checkOut && checkOut.status === 'denied') {
                strikes.push({ date, type: 'denied-checkout', submission: checkOut });
            }
            
            // Check for missing check-out
            if (checkIn && !checkOut && isPastDate) {
                strikes.push({ date, type: 'missing-checkout' });
            }
            
            // Check for missing check-in
            if (checkOut && !checkIn && isPastDate) {
                strikes.push({ date, type: 'missing-checkin' });
            }
        });
        
        const totalStrikes = strikes.length;
        const maxStrikes = 5;

        // Render grouped submissions (most recent first)
        history.innerHTML = Object.keys(groupedByDate).map(date => {
            const { checkIn, checkOut } = groupedByDate[date];
            const hasMissingCheckout = checkIn && !checkOut && new Date(date) < new Date(new Date().toDateString());
            const hasMissingCheckin = checkOut && !checkIn && new Date(date) < new Date(new Date().toDateString());
            const cardId = `card-${date.replace(/\s/g, '-')}`;
            const detailsId = `details-${date.replace(/\s/g, '-')}`;
            
            // Get strikes for this date
            const dateStrikes = strikes.filter(s => s.date === date).map(s => {
                const strikeNumber = strikes.indexOf(s) + 1; // Chronological strike number across all dates
                let strikeText = '';
                if (s.type === 'denied-checkin') {
                    strikeText = `PPE Denied (Check-In)`;
                } else if (s.type === 'denied-checkout') {
                    strikeText = `PPE Denied (Check-Out)`;
                } else if (s.type === 'missing-checkout') {
                    strikeText = `Missing Check-Out`;
                } else if (s.type === 'missing-checkin') {
                    strikeText = `Missing Check-In`;
                }
                return { number: strikeNumber, text: strikeText };
            });
            
            return `
            <div class="submission-card ${hasMissingCheckout || hasMissingCheckin ? 'system-flagged' : ''}" style="margin-bottom: 16px;">
                <div class="submission-info" style="width: 100%;">
                    <div class="submission-header" style="margin-bottom: 12px; cursor: pointer; display: flex; justify-content: space-between; align-items: center;" onclick="app.toggleDetails('${detailsId}')">
                        <div style="flex: 1;">
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <strong style="font-size: 16px; color: #003366;">${date}</strong>
                            </div>
                            ${dateStrikes.length > 0 ? `
                                <div style="margin-top: 4px; display: flex; flex-direction: column; gap: 2px;">
                                    ${dateStrikes.reverse().map(strike => `
                                        <span style="font-size: 11px; font-weight: 600; color: #ffc107;">
                                            Strike ${strike.number}, ${strike.number} of ${maxStrikes} - ${strike.text}
                                        </span>
                                    `).join('')}
                                </div>
                            ` : ''}
                        </div>
                        <svg id="arrow-${detailsId}" viewBox="0 0 24 24" width="20" height="20" style="fill: #666; transition: transform 0.3s;">
                            <path d="M7 10l5 5 5-5z"/>
                        </svg>
                    </div>
                    
                    <div id="${detailsId}" style="display: none;">
                    ${checkIn ? `
                    <div style="background: #f8f9fa; padding: 12px; border-radius: 8px; margin-bottom: 8px;">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                            <div>
                                <span class="check-type-badge check-in">CHECK IN</span>
                                <span style="margin-left: 8px; color: var(--text-secondary);">${new Date(checkIn.timestamp).toLocaleTimeString()}</span>
                            </div>
                            <span class="submission-status status-${checkIn.status}">${checkIn.status.toUpperCase()}</span>
                        </div>
                        <div class="submission-ppe">
                            ${checkIn.ppeItems.map(item => `<span class="ppe-badge">${this.formatPPEItem(item)}</span>`).join('')}
                        </div>
                        ${checkIn.notes ? `
                            <p style="font-size: 13px; color: #555; margin-top: 8px; font-style: italic;">
                                Note: ${checkIn.notes}
                            </p>
                        ` : ''}
                        ${checkIn.signature ? `
                            <div style="margin-top: 8px; padding: 8px; background: white; border-radius: 4px; border: 1px solid #e0e0e0;">
                                <div style="font-size: 12px; color: #666; margin-bottom: 4px;">Employee Signature:</div>
                                <img src="${checkIn.signature}" alt="Signature" style="max-width: 200px; height: auto; border: 1px solid #ddd; border-radius: 4px;">
                            </div>
                        ` : ''}
                        ${checkIn.status === 'denied' ? `
                            <p style="font-size: 14px; color: var(--danger-color); margin-top: 8px; font-weight: 600;">
                                Strike - PPE Denied (Total Strikes: ${totalStrikes} of ${maxStrikes})
                            </p>
                        ` : ''}
                        ${checkIn.supervisorNotes ? `
                            <p style="font-size: 13px; color: var(--text-secondary); margin-top: 8px;">
                                <strong>Supervisor Notes:</strong> ${checkIn.supervisorNotes}
                            </p>
                        ` : ''}
                    </div>
                    ` : ''}
                    
                    ${checkOut ? `
                    <div style="background: #f8f9fa; padding: 12px; border-radius: 8px; margin-bottom: 8px;">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                            <div>
                                <span class="check-type-badge check-out">CHECK OUT</span>
                                <span style="margin-left: 8px; color: var(--text-secondary);">${new Date(checkOut.timestamp).toLocaleTimeString()}</span>
                            </div>
                            <span class="submission-status status-${checkOut.status}">${checkOut.status.toUpperCase()}</span>
                        </div>
                        <div class="submission-ppe">
                            ${checkOut.ppeItems.map(item => `<span class="ppe-badge">${this.formatPPEItem(item)}</span>`).join('')}
                        </div>
                        ${checkOut.notes ? `
                            <p style="font-size: 13px; color: #555; margin-top: 8px; font-style: italic;">
                                Note: ${checkOut.notes}
                            </p>
                        ` : ''}
                        ${checkOut.signature ? `
                            <div style="margin-top: 8px; padding: 8px; background: white; border-radius: 4px; border: 1px solid #e0e0e0;">
                                <div style="font-size: 12px; color: #666; margin-bottom: 4px;">Employee Signature:</div>
                                <img src="${checkOut.signature}" alt="Signature" style="max-width: 200px; height: auto; border: 1px solid #ddd; border-radius: 4px;">
                            </div>
                        ` : ''}
                        ${checkOut.status === 'denied' ? `
                            <p style="font-size: 14px; color: var(--danger-color); margin-top: 8px; font-weight: 600;">
                                Strike - PPE Denied (Total Strikes: ${totalStrikes} of ${maxStrikes})
                            </p>
                        ` : ''}
                        ${checkOut.supervisorNotes ? `
                            <p style="font-size: 13px; color: var(--text-secondary); margin-top: 8px;">
                                <strong>Supervisor Notes:</strong> ${checkOut.supervisorNotes}
                            </p>
                        ` : ''}
                    </div>
                    ` : ''}
                    
                    ${hasMissingCheckout ? `
                        <div style="background: #fff3cd; border: 1px solid #ffc107; border-radius: 4px; padding: 8px; margin-bottom: 8px; font-size: 13px; color: #856404;">
                            <strong>STRIKE - MISSING CHECK-OUT:</strong> Check-in submitted without corresponding check-out for this workday.
                            <br><span style="font-weight: 600; margin-top: 4px; display: block;">Total Strikes: ${totalStrikes} of ${maxStrikes}</span>
                        </div>
                    ` : ''}
                    ${hasMissingCheckin ? `
                        <div style="background: #fff3cd; border: 1px solid #ffc107; border-radius: 4px; padding: 8px; margin-bottom: 8px; font-size: 13px; color: #856404;">
                            <strong>STRIKE - MISSING CHECK-IN:</strong> Check-out submitted without corresponding check-in for this workday.
                            <br><span style="font-weight: 600; margin-top: 4px; display: block;">Total Strikes: ${totalStrikes} of ${maxStrikes}</span>
                        </div>
                    ` : ''}
                    
                    <button onclick="app.togglePhotos('${cardId}')" class="btn btn-secondary btn-sm" style="width: 100%; margin-top: 8px;">
                        <svg viewBox="0 0 24 24" width="16" height="16" style="vertical-align: middle; margin-right: 4px;">
                            <path fill="currentColor" d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/>
                        </svg>
                        View Photos
                    </button>
                    
                    <div id="${cardId}" style="display: none; margin-top: 12px; padding-top: 12px; border-top: 1px solid #e0e0e0;">
                        ${this.renderPhotosList(checkIn, checkOut)}
                    </div>
                    </div>
                </div>
            </div>
            `;
        }).join('');
        
        // Update strike counter
        this.updateUserInfo();
    }

    renderPhotosList(checkIn, checkOut) {
        let html = '';
        
        if (checkIn) {
            html += '<div style="margin-bottom: 16px;"><strong style="color: #003366;">Check-In Photos:</strong></div>';
            html += this.renderSubmissionPhotos(checkIn);
        }
        
        if (checkOut) {
            html += '<div style="margin-bottom: 16px; margin-top: 16px;"><strong style="color: #003366;">Check-Out Photos:</strong></div>';
            html += this.renderSubmissionPhotos(checkOut);
        }
        
        return html;
    }

    renderSubmissionPhotos(submission) {
        let html = '<div style="display: flex; flex-direction: column; gap: 12px;">';
        
        // PPE item photos
        if (submission.ppePhotos) {
            Object.keys(submission.ppePhotos).forEach((ppeItem, itemIndex) => {
                const photos = submission.ppePhotos[ppeItem];
                html += `
                    <div style="background: #f8f9fa; padding: 12px; border-radius: 8px;">
                        <div style="font-weight: 600; margin-bottom: 8px; color: #333;">${this.formatPPEItem(ppeItem)}</div>
                        <div style="display: flex; flex-direction: column; gap: 8px;">
                `;
                
                ['side', 'top', 'bottom'].forEach(angle => {
                    if (photos[angle]) {
                        const photoId = `${submission.id}-${ppeItem}-${angle}`;
                        html += `
                            <div style="display: flex; align-items: center; justify-content: space-between; padding: 8px; background: white; border-radius: 4px;">
                                <span style="font-size: 13px; color: var(--text-secondary); text-transform: capitalize;">${angle} View</span>
                                <a href="${photos[angle]}" download="${ppeItem}-${angle}-${new Date(submission.timestamp).toISOString().split('T')[0]}.png" 
                                   class="btn btn-secondary btn-sm" style="text-decoration: none; padding: 4px 12px;">
                                    <svg viewBox="0 0 24 24" width="14" height="14" style="vertical-align: middle; margin-right: 4px;">
                                        <path fill="currentColor" d="M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z"/>
                                    </svg>
                                    Download
                                </a>
                            </div>
                        `;
                    }
                });
                
                html += '</div></div>';
            });
        }
        
        // Final photo
        if (submission.finalPhoto) {
            html += `
                <div style="background: #f8f9fa; padding: 12px; border-radius: 8px;">
                    <div style="font-weight: 600; margin-bottom: 8px; color: #333;">Full PPE Photo</div>
                    <div style="display: flex; align-items: center; justify-content: space-between; padding: 8px; background: white; border-radius: 4px;">
                        <span style="font-size: 13px; color: var(--text-secondary);">Complete Setup</span>
                        <a href="${submission.finalPhoto}" download="full-ppe-${new Date(submission.timestamp).toISOString().split('T')[0]}.png" 
                           class="btn btn-secondary btn-sm" style="text-decoration: none; padding: 4px 12px;">
                            <svg viewBox="0 0 24 24" width="14" height="14" style="vertical-align: middle; margin-right: 4px;">
                                <path fill="currentColor" d="M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z"/>
                            </svg>
                            Download
                        </a>
                    </div>
                </div>
            `;
        }
        
        html += '</div>';
        return html;
    }

    togglePhotos(cardId) {
        const element = document.getElementById(cardId);
        if (element) {
            element.style.display = element.style.display === 'none' ? 'block' : 'none';
        }
    }

    toggleDetails(detailsId) {
        const element = document.getElementById(detailsId);
        const arrow = document.getElementById(`arrow-${detailsId}`);
        if (element) {
            const isHidden = element.style.display === 'none';
            element.style.display = isHidden ? 'block' : 'none';
            if (arrow) {
                arrow.style.transform = isHidden ? 'rotate(180deg)' : 'rotate(0deg)';
            }
        }
    }

    // ==================== SUPERVISOR SCREEN ====================
    setupSupervisorScreen() {
        const logoutBtn = document.getElementById('supervisorLogoutBtn');
        const openWebsiteBtn = document.getElementById('openWebsiteBtn');
        const exportBtn = document.getElementById('exportLogsBtn');
        const filterStatus = document.getElementById('filterStatus');
        const filterCheckType = document.getElementById('filterCheckType');
        const filterDate = document.getElementById('filterDate');

        if (logoutBtn) logoutBtn.addEventListener('click', () => this.handleLogout());
        if (openWebsiteBtn) openWebsiteBtn.addEventListener('click', () => {
            // Open the web version (home.html) in a new window/tab
            const webUrl = window.location.origin + window.location.pathname.replace(/[^\/]*$/, '') + 'home.html';
            window.open(webUrl, '_blank');
        });
        if (exportBtn) exportBtn.addEventListener('click', () => this.exportLogs());
        if (filterStatus) filterStatus.addEventListener('change', () => this.loadSubmissionList());
        if (filterCheckType) filterCheckType.addEventListener('change', () => this.loadSubmissionList());
        if (filterDate) {
            filterDate.addEventListener('change', () => this.loadSubmissionList());
            // Set default date to today
            filterDate.value = new Date().toISOString().split('T')[0];
        }

        // Set up supervisor admin panel tab switching (now using cards instead of tabs)
        document.querySelectorAll('#supervisorAdminPanel .admin-task-card').forEach(card => {
            card.addEventListener('click', (e) => {
                const tabName = e.currentTarget.dataset.tab;
                this.switchSupervisorTab(tabName);
            });
        });
    }

    switchSupervisorTab(tabName) {
        // Highlight selected card
        document.querySelectorAll('#supervisorAdminPanel .admin-task-card').forEach(card => {
            if (card.dataset.tab === tabName) {
                card.style.borderColor = '#667eea';
                card.style.borderWidth = '2px';
                card.style.transform = 'translateY(-2px)';
            } else {
                card.style.borderColor = '';
                card.style.borderWidth = '';
                card.style.transform = '';
            }
        });

        // Switch tab content
        document.querySelectorAll('#supervisorAdminPanel .tab-content').forEach(c => c.classList.remove('active'));
        const tabContent = document.getElementById('supervisor' + tabName.charAt(0).toUpperCase() + tabName.slice(1) + 'Tab');
        if (tabContent) tabContent.classList.add('active');
        
        this.loadAdminTab(tabName);
    }

    loadSubmissionList() {
        const status = document.getElementById('filterStatus').value;
        const checkType = document.getElementById('filterCheckType')?.value || 'all';
        const date = document.getElementById('filterDate').value;

        let filtered = [...this.submissions];

        // Filter by status
        if (status !== 'all') {
            filtered = filtered.filter(s => s.status === status);
        }

        // Filter by check type
        if (checkType !== 'all') {
            filtered = filtered.filter(s => s.checkType === checkType);
        }

        // Filter by date
        if (date) {
            const filterDate = new Date(date).toDateString();
            filtered = filtered.filter(s => {
                const subDate = new Date(s.timestamp).toDateString();
                return subDate === filterDate;
            });
        }

        const list = document.getElementById('submissionList');
        
        if (filtered.length === 0) {
            list.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 40px;">No submissions found</p>';
            return;
        }

        list.innerHTML = filtered.map(sub => {
            // Check if this check-in has a matching check-out OR check-out has matching check-in
            const missingCheckout = this.checkMissingCheckout(sub);
            const missingCheckin = this.checkMissingCheckin(sub);
            
            return `
            <div class="submission-card ${sub.systemFlag || missingCheckout || missingCheckin ? 'system-flagged' : ''}">
                ${sub.finalPhoto ? `<img src="${sub.finalPhoto || sub.imageData || ''}" class="submission-image" alt="PPE submission">` : 
                  `<div class="submission-image missing-photo">
                      <svg viewBox="0 0 24 24" style="width: 48px; height: 48px; fill: #999;">
                          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                      </svg>
                      <span style="color: #999; font-size: 12px;">No Photo</span>
                  </div>`
                }
                ${missingCheckout ? `
                <div class="submission-image missing-photo" style="background: #fff3cd; border-color: #ffc107;">
                    <svg viewBox="0 0 24 24" style="width: 48px; height: 48px; fill: #856404;">
                        <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/>
                    </svg>
                    <span style="color: #856404; font-size: 13px; font-weight: 600; text-align: center; padding: 0 10px;">NO CHECK-OUT SUBMITTED</span>
                </div>
                ` : ''}
                ${missingCheckin ? `
                <div class="submission-image missing-photo" style="background: #fff3cd; border-color: #ffc107;">
                    <svg viewBox="0 0 24 24" style="width: 48px; height: 48px; fill: #856404;">
                        <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/>
                    </svg>
                    <span style="color: #856404; font-size: 13px; font-weight: 600; text-align: center; padding: 0 10px;">NO CHECK-IN SUBMITTED</span>
                </div>
                ` : ''}
                <div class="submission-info">
                    <div class="submission-header">
                        <span class="submission-worker">${sub.worker}</span>
                        <span class="submission-status status-${sub.status}">${sub.systemFlag ? 'FLAGGED' : sub.status.toUpperCase()}</span>
                    </div>
                    <div class="submission-time">${this.formatDateTime(sub.timestamp)}</div>
                    ${missingCheckout ? `
                        <div style="background: #fff3cd; border: 1px solid #ffc107; border-radius: 4px; padding: 8px; margin: 8px 0; font-size: 13px; color: #856404;">
                            <strong>⚠️ SYSTEM ALERT:</strong> Check-in submitted without corresponding check-out for this workday.
                        </div>
                    ` : ''}
                    ${missingCheckin ? `
                        <div style="background: #fff3cd; border: 1px solid #ffc107; border-radius: 4px; padding: 8px; margin: 8px 0; font-size: 13px; color: #856404;">
                            <strong>⚠️ SYSTEM ALERT:</strong> Check-out submitted without corresponding check-in for this workday.
                        </div>
                    ` : ''}
                    ${sub.checkType === 'missing' ? `
                        <div style="background: #fff3cd; border: 1px solid #ffc107; border-radius: 4px; padding: 8px; margin: 8px 0; font-size: 13px; color: #856404;">
                            <strong>⚠️ SYSTEM ALERT:</strong> ${sub.flagReason || 'Missing check-in/check-out'}
                        </div>
                    ` : ''}
                    <div class="submission-ppe">
                        ${sub.ppeItems.length > 0 ? sub.ppeItems.map(item => `<span class="ppe-badge">${this.formatPPEItem(item)}</span>`).join('') : '<span style="color: #999;">No PPE recorded</span>'}
                    </div>
                    ${sub.aiEnabled && sub.aiResults ? `
                        <p style="font-size: 14px; color: var(--primary-color); margin-top: 8px;">
                            <strong>AI Compliance:</strong> ${sub.aiResults?.overall || 0}%
                        </p>
                    ` : ''}
                    ${sub.status === 'pending' ? `
                        <div class="submission-actions">
                            <button class="btn btn-success" onclick="app.reviewSubmission('${sub.id}')">
                                Review
                            </button>
                        </div>
                    ` : `
                        <button class="btn btn-secondary" onclick="app.viewSubmission('${sub.id}')" style="margin-top: 12px;">
                            View Details
                        </button>
                    `}
                </div>
            </div>
        `;
        }).join('');

        this.updateStats();
    }

    checkMissingCheckout(submission) {
        // Only check for check-ins (not check-outs or missing types)
        if (submission.checkType !== 'check-in') return false;
        
        // Get the date of this check-in
        const checkInDate = new Date(submission.timestamp).toDateString();
        const checkInWorker = submission.worker;
        
        // Look for a check-out from the same worker on the same day
        const hasCheckOut = this.submissions.some(sub => {
            return sub.worker === checkInWorker &&
                   sub.checkType === 'check-out' &&
                   new Date(sub.timestamp).toDateString() === checkInDate;
        });
        
        // If check-in is from today or future, don't flag it yet (they might still check out)
        const isToday = checkInDate === new Date().toDateString();
        const isFuture = new Date(submission.timestamp) > new Date();
        
        if (isToday || isFuture) return false;
        
        // If no check-out found for past check-in, flag it
        return !hasCheckOut;
    }

    checkMissingCheckin(submission) {
        // Only check for check-outs (not check-ins or missing types)
        if (submission.checkType !== 'check-out') return false;
        
        // Get the date of this check-out
        const checkOutDate = new Date(submission.timestamp).toDateString();
        const checkOutWorker = submission.worker;
        
        // Look for a check-in from the same worker on the same day
        const hasCheckIn = this.submissions.some(sub => {
            return sub.worker === checkOutWorker &&
                   sub.checkType === 'check-in' &&
                   new Date(sub.timestamp).toDateString() === checkOutDate;
        });
        
        // If check-out is from today or future, don't flag it yet
        const isToday = checkOutDate === new Date().toDateString();
        const isFuture = new Date(submission.timestamp) > new Date();
        
        if (isToday || isFuture) return false;
        
        // If no check-in found for past check-out, flag it
        return !hasCheckIn;
    }

    updateStats() {
        const today = new Date().toDateString();
        const todaySubmissions = this.submissions.filter(s => 
            new Date(s.timestamp).toDateString() === today
        );

        const pending = this.submissions.filter(s => s.status === 'pending').length;
        const approved = todaySubmissions.filter(s => s.status === 'approved').length;
        const denied = todaySubmissions.filter(s => s.status === 'denied').length;
        const total = approved + denied;
        const compliance = total > 0 ? Math.round((approved / total) * 100) : 100;

        document.getElementById('pendingCount').textContent = pending;
        document.getElementById('approvedCount').textContent = approved;
        document.getElementById('deniedCount').textContent = denied;
        document.getElementById('complianceRate').textContent = compliance + '%';
    }

    reviewSubmission(id) {
        this.currentSubmissionId = id;
        const submission = this.submissions.find(s => s.id === id);
        if (!submission) return;

        // Populate modal
        const modalImage = document.getElementById('modalImage');
        const imageGallery = this.createImageGallery(submission);
        
        // Replace single image with gallery
        modalImage.style.display = 'none';
        const modalBody = document.querySelector('.modal-body');
        const existingGallery = modalBody.querySelector('.image-gallery');
        if (existingGallery) existingGallery.remove();
        modalBody.insertBefore(imageGallery, modalBody.firstChild);
        
        document.getElementById('modalWorker').textContent = submission.worker;
        document.getElementById('modalTime').textContent = this.formatDateTime(submission.timestamp);
        document.getElementById('modalPPE').textContent = submission.ppeItems.map(i => this.formatPPEItem(i)).join(', ');
        document.getElementById('modalAI').textContent = submission.aiEnabled ? `Enabled (${submission.aiResults?.overall || 0}% compliance)` : 'Disabled';
        document.getElementById('modalNotes').textContent = submission.notes || 'None';
        document.getElementById('supervisorNotes').value = '';

        // Show AI results if available
        if (submission.aiEnabled && submission.aiResults) {
            const aiResults = document.getElementById('aiResults');
            const aiDetails = document.getElementById('aiDetectionDetails');
            
            aiDetails.innerHTML = submission.aiResults.detected.map(item => `
                <div class="ai-detection-item">
                    <span>${this.formatPPEItem(item)}</span>
                    <span class="ai-confidence ${this.getConfidenceClass(submission.aiResults.confidence[item])}">
                        ${Math.round(submission.aiResults.confidence[item])}%
                    </span>
                </div>
            `).join('');
            
            aiResults.style.display = 'block';
        } else {
            document.getElementById('aiResults').style.display = 'none';
        }

        this.showModal();
    }

    createImageGallery(submission) {
        const gallery = document.createElement('div');
        gallery.className = 'image-gallery';
        
        // Add individual PPE photos if they exist
        if (submission.ppePhotos) {
            submission.ppeItems.forEach(item => {
                const photos = submission.ppePhotos[item];
                if (photos) {
                    ['side', 'top', 'bottom'].forEach(view => {
                        if (photos[view]) {
                            const galleryItem = document.createElement('div');
                            galleryItem.className = 'gallery-item';
                            galleryItem.innerHTML = `
                                <span class="gallery-label">${this.formatPPEItem(item)} - ${view}</span>
                                <img src="${photos[view]}" class="gallery-image" alt="${item} ${view}">
                            `;
                            gallery.appendChild(galleryItem);
                        }
                    });
                }
            });
        }
        
        // Add final photo
        if (submission.finalPhoto) {
            const finalItem = document.createElement('div');
            finalItem.className = 'gallery-item final-photo-gallery';
            finalItem.innerHTML = `
                <span class="gallery-label">Final - Wearing All PPE</span>
                <img src="${submission.finalPhoto}" class="gallery-image" alt="Final photo">
            `;
            gallery.appendChild(finalItem);
        } else if (submission.imageData) {
            // Legacy single image support
            const imageItem = document.createElement('div');
            imageItem.className = 'gallery-item final-photo-gallery';
            imageItem.innerHTML = `
                <span class="gallery-label">PPE Photo</span>
                <img src="${submission.imageData}" class="gallery-image" alt="PPE photo">
            `;
            gallery.appendChild(imageItem);
        }
        
        return gallery;
    }

    viewSubmission(id) {
        this.reviewSubmission(id);
        
        // Hide action buttons for already reviewed submissions
        const submission = this.submissions.find(s => s.id === id);
        if (submission && submission.status !== 'pending') {
            document.getElementById('approveBtn').style.display = 'none';
            document.getElementById('denyBtn').style.display = 'none';
            document.getElementById('supervisorNotes').disabled = true;
        }
    }

    getConfidenceClass(confidence) {
        if (confidence >= 80) return 'confidence-high';
        if (confidence >= 60) return 'confidence-medium';
        return 'confidence-low';
    }

    approveSubmission() {
        const submission = this.submissions.find(s => s.id === this.currentSubmissionId);
        if (!submission) return;

        submission.status = 'approved';
        submission.reviewedBy = this.currentUser;
        submission.reviewedAt = new Date().toISOString();
        submission.supervisorNotes = document.getElementById('supervisorNotes').value.trim() || 'Approved';

        this.saveSubmissions();
        this.hideModal();
        this.loadSubmissionList();
        this.showToast('Submission approved', 'success');
        
        this.logAuditEvent('APPROVE', submission);
        
        // Update strike counter for worker if viewing as worker
        if (this.currentRole === 'worker') {
            this.updateUserInfo();
        }
    }

    denySubmission() {
        const supervisorNotes = document.getElementById('supervisorNotes').value.trim();
        
        if (!supervisorNotes) {
            this.showToast('Please provide a reason for denial', 'error');
            return;
        }

        const submission = this.submissions.find(s => s.id === this.currentSubmissionId);
        if (!submission) return;

        submission.status = 'denied';
        submission.reviewedBy = this.currentUser;
        submission.reviewedAt = new Date().toISOString();
        submission.supervisorNotes = supervisorNotes;

        this.saveSubmissions();
        this.hideModal();
        this.loadSubmissionList();
        this.showToast('Submission denied', 'error');
        
        this.logAuditEvent('DENY', submission);
        
        // Update strike counter for worker if viewing as worker
        if (this.currentRole === 'worker') {
            this.updateUserInfo();
        }
    }

    // ==================== ADMIN SCREEN ====================
    setupAdminScreen() {
        const logoutBtn = document.getElementById('adminLogoutBtn');
        const exportAllBtn = document.getElementById('exportAllLogsBtn');
        const clearDataBtn = document.getElementById('clearDataBtn');
        const savePPEConfigBtn = document.getElementById('savePPEConfigBtn');

        if (logoutBtn) logoutBtn.addEventListener('click', () => this.handleLogout());
        if (exportAllBtn) exportAllBtn.addEventListener('click', () => this.exportLogs());
        if (clearDataBtn) clearDataBtn.addEventListener('click', () => this.clearAllData());
        if (savePPEConfigBtn) savePPEConfigBtn.addEventListener('click', () => this.savePPEConfig());

        // Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
                
                e.target.classList.add('active');
                const tabName = e.target.dataset.tab;
                document.getElementById(tabName + 'Tab').classList.add('active');
                
                this.loadAdminTab(tabName);
            });
        });

        // Filters
        const adminFilterStatus = document.getElementById('adminFilterStatus');
        const adminFilterDate = document.getElementById('adminFilterDate');
        const auditFilterAction = document.getElementById('auditFilterAction');
        const auditFilterDate = document.getElementById('auditFilterDate');

        if (adminFilterStatus) adminFilterStatus.addEventListener('change', () => this.loadAdminSubmissions());
        if (adminFilterDate) adminFilterDate.addEventListener('change', () => this.loadAdminSubmissions());
        if (auditFilterAction) auditFilterAction.addEventListener('change', () => this.loadAuditLog());
        if (auditFilterDate) auditFilterDate.addEventListener('change', () => this.loadAuditLog());
    }

    savePPEConfig() {
        const checkboxes = document.querySelectorAll('.ppe-config-checkbox:checked');
        const required = Array.from(checkboxes).map(cb => cb.value);
        
        if (required.length === 0) {
            this.showToast('Please select at least one PPE item', 'error');
            return;
        }

        const aiEnabled = document.getElementById('aiDetectionConfig').checked;
        const acknowledgementText = document.getElementById('acknowledgementTextConfig')?.value || this.getDefaultAcknowledgementText();

        localStorage.setItem('snapSafeRequiredPPE', JSON.stringify(required));
        localStorage.setItem('snapSafeAIEnabled', JSON.stringify(aiEnabled));
        localStorage.setItem('snapSafeAcknowledgementText', acknowledgementText);
        
        this.requiredPPE = required;
        
        this.showToast('PPE configuration saved successfully', 'success');
    }

    loadRequiredPPE() {
        const stored = localStorage.getItem('snapSafeRequiredPPE');
        // Default required items
        return stored ? JSON.parse(stored) : ['hard-hat', 'safety-vest', 'safety-glasses'];
    }

    loadPPEConfig() {
        const checkboxes = document.querySelectorAll('.ppe-config-checkbox');
        checkboxes.forEach(cb => {
            cb.checked = this.requiredPPE.includes(cb.value);
        });
        
        // Load AI detection setting
        const aiEnabled = this.getAIDetectionSetting();
        const aiCheckbox = document.getElementById('aiDetectionConfig');
        if (aiCheckbox) {
            aiCheckbox.checked = aiEnabled;
        }
        
        // Load acknowledgement text
        const acknowledgementTextArea = document.getElementById('acknowledgementTextConfig');
        if (acknowledgementTextArea) {
            acknowledgementTextArea.value = this.getAcknowledgementText();
        }
    }

    getDefaultAcknowledgementText() {
        return "I acknowledge that I have been trained in the company's Personal Protective Equipment (PPE) requirements and understand all related safety procedures. I agree to wear the required PPE correctly and consistently throughout my shift and during all work activities. I further confirm that any images or documentation I submit accurately represent the PPE I was wearing at the time the image was taken and throughout the remainder of the shift.";
    }

    getAcknowledgementText() {
        const stored = localStorage.getItem('snapSafeAcknowledgementText');
        return stored || this.getDefaultAcknowledgementText();
    }

    getAIDetectionSetting() {
        const stored = localStorage.getItem('snapSafeAIEnabled');
        return stored ? JSON.parse(stored) : true; // Default to enabled
    }

    loadAdminTab(tabName) {
        switch(tabName) {
            case 'overview':
                this.loadAdminOverview();
                break;
            case 'config':
                this.loadPPEConfig();
                break;
            case 'users':
                this.loadUsersList();
                break;
            case 'submissions':
                this.loadAdminSubmissions();
                break;
            case 'audit':
                this.loadAuditLog();
                break;
            case 'analytics':
                this.loadAnalytics();
                break;
            case 'history':
                this.loadHistory();
                break;
        }
    }

    loadAdminOverview() {
        this.updateAdminStats();
        
        // Recent Activity
        const logs = this.loadAuditLogs().slice(-10).reverse();
        const activityList = document.getElementById('recentActivity');
        
        if (logs.length === 0) {
            activityList.innerHTML = '<p style="color: var(--text-secondary); text-align: center;">No activity yet</p>';
        } else {
            activityList.innerHTML = logs.map(log => `
                <div class="activity-item">
                    <div>
                        <strong>${log.user}</strong> ${this.getActionText(log.action)}
                        ${log.worker && log.worker !== log.user ? ` for ${log.worker}` : ''}
                    </div>
                    <div class="activity-time">${this.formatTimeAgo(log.timestamp)}</div>
                </div>
            `).join('');
        }

        // Worker Compliance
        const workers = this.getWorkerStats();
        const complianceList = document.getElementById('workerCompliance');
        
        if (workers.length === 0) {
            complianceList.innerHTML = '<p style="color: var(--text-secondary); text-align: center;">No worker data yet</p>';
        } else {
            complianceList.innerHTML = workers.map(worker => `
                <div class="compliance-item">
                    <strong style="min-width: 100px;">${worker.name}</strong>
                    <div class="compliance-bar">
                        <div class="compliance-fill" style="width: ${worker.compliance}%"></div>
                    </div>
                    <span style="min-width: 60px; text-align: right;">
                        ${worker.approved}/${worker.total} (${worker.compliance}%)
                    </span>
                </div>
            `).join('');
        }
    }

    getActionText(action) {
        const texts = {
            'SUBMIT': 'submitted PPE check',
            'APPROVE': 'approved submission',
            'DENY': 'denied submission'
        };
        return texts[action] || action.toLowerCase();
    }

    getWorkerStats() {
        const workerMap = {};
        
        this.submissions.forEach(sub => {
            if (!workerMap[sub.worker]) {
                workerMap[sub.worker] = { approved: 0, total: 0 };
            }
            
            if (sub.status !== 'pending') {
                workerMap[sub.worker].total++;
                if (sub.status === 'approved') {
                    workerMap[sub.worker].approved++;
                }
            }
        });

        return Object.entries(workerMap).map(([name, stats]) => ({
            name,
            approved: stats.approved,
            total: stats.total,
            compliance: stats.total > 0 ? Math.round((stats.approved / stats.total) * 100) : 100
        })).sort((a, b) => b.total - a.total);
    }

    loadAnalytics() {
        // Load demo submissions if in demo mode
        const isDemoMode = localStorage.getItem('isDemoMode') === 'true';
        if (isDemoMode) {
            const demoSubmissions = localStorage.getItem('demoSubmissions');
            if (demoSubmissions) {
                this.submissions = JSON.parse(demoSubmissions);
                console.log('📊 Loaded demo submissions for analytics:', this.submissions.length);
            }
        }

        // Update analytics stats
        const totalCheckins = document.getElementById('analyticsTotalCheckins');
        const compliance = document.getElementById('analyticsCompliance');
        const issues = document.getElementById('analyticsIssues');
        const activeEmployees = document.getElementById('analyticsActiveEmployees');

        if (totalCheckins) totalCheckins.textContent = this.submissions.length;
        
        const approvedCount = this.submissions.filter(s => s.status === 'approved').length;
        const complianceRate = this.submissions.length > 0 ? 
            Math.round((approvedCount / this.submissions.length) * 100) : 100;
        if (compliance) compliance.textContent = complianceRate + '%';
        
        const flaggedCount = this.submissions.filter(s => s.status === 'flagged' || s.status === 'denied').length;
        if (issues) issues.textContent = flaggedCount;
        
        const uniqueEmployees = new Set(this.submissions.map(s => s.worker)).size;
        if (activeEmployees) activeEmployees.textContent = uniqueEmployees;

        // Calculate Site Compliance Breakdown
        const siteBreakdown = {};
        this.submissions.forEach(sub => {
            const site = sub.site || 'Unknown Site';
            if (!siteBreakdown[site]) {
                siteBreakdown[site] = { total: 0, approved: 0 };
            }
            siteBreakdown[site].total++;
            if (sub.status === 'approved') siteBreakdown[site].approved++;
        });

        const siteBreakdownDiv = document.getElementById('siteComplianceBreakdown');
        if (siteBreakdownDiv && Object.keys(siteBreakdown).length > 0) {
            let html = '<div style="display: grid; gap: 12px;">';
            Object.entries(siteBreakdown).sort((a, b) => b[1].total - a[1].total).forEach(([site, data]) => {
                const percent = Math.round((data.approved / data.total) * 100);
                const color = percent >= 90 ? '#10b981' : percent >= 70 ? '#f59e0b' : '#ef4444';
                html += `
                    <div style="background: white; padding: 12px; border-radius: 8px; border: 1px solid #e5e7eb;">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                            <span style="font-weight: 600; color: #1f2937;">${site}</span>
                            <span style="font-weight: 700; color: ${color}; font-size: 18px;">${percent}%</span>
                        </div>
                        <div style="background: #f3f4f6; height: 8px; border-radius: 4px; overflow: hidden;">
                            <div style="background: ${color}; height: 100%; width: ${percent}%; transition: width 0.3s;"></div>
                        </div>
                        <div style="font-size: 12px; color: #6b7280; margin-top: 4px;">
                            ${data.approved} of ${data.total} submissions compliant
                        </div>
                    </div>
                `;
            });
            html += '</div>';
            siteBreakdownDiv.innerHTML = html;
        }

        // Calculate Employee Compliance Breakdown
        const employeeBreakdown = {};
        this.submissions.forEach(sub => {
            const employee = sub.worker || 'Unknown Employee';
            if (!employeeBreakdown[employee]) {
                employeeBreakdown[employee] = { total: 0, approved: 0 };
            }
            employeeBreakdown[employee].total++;
            if (sub.status === 'approved') employeeBreakdown[employee].approved++;
        });

        const employeeBreakdownDiv = document.getElementById('employeeComplianceBreakdown');
        if (employeeBreakdownDiv && Object.keys(employeeBreakdown).length > 0) {
            let html = '<div style="display: grid; gap: 12px;">';
            Object.entries(employeeBreakdown).sort((a, b) => b[1].total - a[1].total).forEach(([employee, data]) => {
                const percent = Math.round((data.approved / data.total) * 100);
                const color = percent >= 90 ? '#10b981' : percent >= 70 ? '#f59e0b' : '#ef4444';
                html += `
                    <div style="background: white; padding: 12px; border-radius: 8px; border: 1px solid #e5e7eb;">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                            <span style="font-weight: 600; color: #1f2937;">${employee}</span>
                            <span style="font-weight: 700; color: ${color}; font-size: 18px;">${percent}%</span>
                        </div>
                        <div style="background: #f3f4f6; height: 8px; border-radius: 4px; overflow: hidden;">
                            <div style="background: ${color}; height: 100%; width: ${percent}%; transition: width 0.3s;"></div>
                        </div>
                        <div style="font-size: 12px; color: #6b7280; margin-top: 4px;">
                            ${data.approved} of ${data.total} submissions compliant
                        </div>
                    </div>
                `;
            });
            html += '</div>';
            employeeBreakdownDiv.innerHTML = html;
        }

        // Calculate Weekly Trends (Last 7 days)
        const now = new Date();
        const weeklyData = {};
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        
        // Initialize last 7 days
        for (let i = 6; i >= 0; i--) {
            const date = new Date(now);
            date.setDate(date.getDate() - i);
            const dayName = days[date.getDay()];
            weeklyData[dayName] = { total: 0, approved: 0 };
        }

        // Count submissions for each day
        this.submissions.forEach(sub => {
            const subDate = new Date(sub.timestamp);
            const daysDiff = Math.floor((now - subDate) / (1000 * 60 * 60 * 24));
            if (daysDiff <= 6) {
                const dayName = days[subDate.getDay()];
                if (weeklyData[dayName]) {
                    weeklyData[dayName].total++;
                    if (sub.status === 'approved') weeklyData[dayName].approved++;
                }
            }
        });

        // Update weekly trend display
        days.forEach(day => {
            const element = document.getElementById(`weekly${day}`);
            if (element && weeklyData[day]) {
                const percent = weeklyData[day].total > 0 ? 
                    Math.round((weeklyData[day].approved / weeklyData[day].total) * 100) : 0;
                element.textContent = weeklyData[day].total > 0 ? `${percent}%` : '-';
            }
        });

        // Calculate Status Distribution
        const statusCounts = {
            approved: this.submissions.filter(s => s.status === 'approved').length,
            pending: this.submissions.filter(s => s.status === 'pending').length,
            flagged: this.submissions.filter(s => s.status === 'flagged').length,
            denied: this.submissions.filter(s => s.status === 'denied').length
        };

        const analyticsApproved = document.getElementById('analyticsApproved');
        const analyticsPending = document.getElementById('analyticsPending');
        const analyticsFlagged = document.getElementById('analyticsFlagged');
        const analyticsDenied = document.getElementById('analyticsDenied');

        if (analyticsApproved) analyticsApproved.textContent = statusCounts.approved;
        if (analyticsPending) analyticsPending.textContent = statusCounts.pending;
        if (analyticsFlagged) analyticsFlagged.textContent = statusCounts.flagged;
        if (analyticsDenied) analyticsDenied.textContent = statusCounts.denied;
    }

    loadHistory() {
        // Load demo submissions if in demo mode
        const isDemoMode = localStorage.getItem('isDemoMode') === 'true';
        if (isDemoMode) {
            const demoSubmissions = localStorage.getItem('demoSubmissions');
            if (demoSubmissions) {
                this.submissions = JSON.parse(demoSubmissions);
                console.log('📊 Loaded demo submissions for history:', this.submissions.length);
            }
        }

        // Update history stats
        const totalRecords = document.getElementById('historyTotalRecords');
        const dateRange = document.getElementById('historyDateRange');
        const exports = document.getElementById('historyExports');
        const lastExport = document.getElementById('historyLastExport');

        if (totalRecords) totalRecords.textContent = this.submissions.length;
        
        // Calculate date range
        if (this.submissions.length > 0) {
            const dates = this.submissions.map(s => new Date(s.timestamp)).sort((a, b) => a - b);
            const firstDate = dates[0].toLocaleDateString();
            const lastDate = dates[dates.length - 1].toLocaleDateString();
            if (dateRange) dateRange.textContent = `${firstDate} - ${lastDate}`;
        } else {
            if (dateRange) dateRange.textContent = '-';
        }
        
        // Get export count from localStorage
        const exportCount = localStorage.getItem('exportCount') || '0';
        if (exports) exports.textContent = exportCount;
        
        // Get last export date
        const lastExportDate = localStorage.getItem('lastExportDate');
        if (lastExport) {
            lastExport.textContent = lastExportDate ? new Date(lastExportDate).toLocaleDateString() : 'Never';
        }

        // Set default dates for filters (last 30 days)
        const startDateInput = document.getElementById('historyStartDate');
        const endDateInput = document.getElementById('historyEndDate');
        if (startDateInput && endDateInput) {
            const end = new Date();
            const start = new Date();
            start.setDate(start.getDate() - 30);
            endDateInput.valueAsDate = end;
            startDateInput.valueAsDate = start;
        }

        // Populate employee dropdown
        const employeeDropdown = document.getElementById('historyEmployee');
        if (employeeDropdown) {
            const uniqueEmployees = [...new Set(this.submissions.map(s => s.worker))];
            employeeDropdown.innerHTML = '<option value="all">All Employees</option>' + 
                uniqueEmployees.map(emp => `<option value="${emp}">${emp}</option>`).join('');
        }

        // Populate site dropdown
        const siteDropdown = document.getElementById('historySite');
        if (siteDropdown) {
            const uniqueSites = [...new Set(this.submissions.map(s => s.site).filter(s => s))];
            siteDropdown.innerHTML = '<option value="all">All Sites</option>' + 
                uniqueSites.map(site => `<option value="${site}">${site}</option>`).join('');
        }

        // Set up filter button event listener
        const filterBtn = document.getElementById('filterHistoryBtn');
        if (filterBtn && !filterBtn.hasListener) {
            filterBtn.hasListener = true;
            filterBtn.addEventListener('click', () => this.filterHistory());
        }

        // Set up PDF generation button
        const generatePDFBtn = document.getElementById('generatePDFBtn');
        if (generatePDFBtn && !generatePDFBtn.hasListener) {
            generatePDFBtn.hasListener = true;
            generatePDFBtn.addEventListener('click', () => this.generateHistoryPDF());
        }

        // Set up OSHA export button listeners
        const oshaBtn = document.getElementById('generateOSHAPDFBtn');
        if (oshaBtn && !oshaBtn.hasListener) {
            oshaBtn.hasListener = true;
            oshaBtn.addEventListener('click', () => this.exportOSHAReport('pdf'));
        }

        const oshaZipBtn = document.getElementById('generateOSHAZipBtn');
        if (oshaZipBtn && !oshaZipBtn.hasListener) {
            oshaZipBtn.hasListener = true;
            oshaZipBtn.addEventListener('click', () => this.exportOSHAReport('zip'));
        }
    }

    filterHistory() {
        const startDate = document.getElementById('historyStartDate')?.value;
        const endDate = document.getElementById('historyEndDate')?.value;
        const employee = document.getElementById('historyEmployee')?.value;
        const site = document.getElementById('historySite')?.value;
        
        let filtered = this.submissions;
        
        // Filter by date range
        if (startDate) {
            filtered = filtered.filter(s => new Date(s.timestamp) >= new Date(startDate));
        }
        if (endDate) {
            filtered = filtered.filter(s => new Date(s.timestamp) <= new Date(endDate + 'T23:59:59'));
        }
        
        // Filter by employee
        if (employee && employee !== 'all') {
            filtered = filtered.filter(s => s.worker === employee);
        }
        
        // Filter by site
        if (site && site !== 'all') {
            filtered = filtered.filter(s => s.site === site);
        }
        
        // Store filtered results for PDF generation
        this.filteredSubmissions = filtered;

        // Update count
        const countEl = document.getElementById('filteredRecordsCount');
        if (countEl) countEl.textContent = filtered.length;
        
        // Display filtered results
        const recordsList = document.getElementById('historyRecordsList');
        if (recordsList) {
            if (filtered.length === 0) {
                recordsList.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 40px;">No records match the selected filters.</p>';
            } else {
                recordsList.innerHTML = filtered.map(record => `
                    <div style="background: white; padding: 16px; border-radius: 8px; margin-bottom: 12px; border: 1px solid #dee2e6;">
                        <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 8px;">
                            <div>
                                <strong style="color: #003366;">${record.worker}</strong>
                                ${record.site ? `<span style="color: var(--text-secondary); margin-left: 8px;">@ ${record.site}</span>` : ''}
                            </div>
                            <span class="status-badge status-${record.status}">${record.status}</span>
                        </div>
                        <div style="font-size: 14px; color: var(--text-secondary);">
                            ${new Date(record.timestamp).toLocaleString()}
                        </div>
                        ${record.reviewedBy ? `<div style="font-size: 14px; color: var(--text-secondary); margin-top: 4px;">Reviewed by: ${record.reviewedBy}</div>` : ''}
                        ${record.photo ? `
                            <div style="margin-top: 12px;">
                                <img src="${record.photo}" style="max-width: 200px; border-radius: 8px; border: 1px solid #dee2e6;" alt="Submission photo">
                            </div>
                        ` : ''}
                    </div>
                `).join('');
            }
        }
    }

    generateHistoryPDF() {
        const filtered = this.filteredSubmissions || this.submissions;
        
        if (filtered.length === 0) {
            alert('No records to export. Please apply filters first.');
            return;
        }

        // Get options
        const includeImages = document.getElementById('includeImages')?.checked ?? true;
        const includeTimestamps = document.getElementById('includeTimestamps')?.checked ?? true;
        const includeNotes = document.getElementById('includeNotes')?.checked ?? true;
        const includeSignatures = document.getElementById('includeSignatures')?.checked ?? true;
        const reportType = document.getElementById('historyReportType')?.value || 'osha-full';
        const companyName = document.getElementById('companyNameInput')?.value || 'PPE Vault';

        // Generate PDF content
        let pdfContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>${reportType.toUpperCase()} Report</title>
    <style>
        body { font-family: Arial, sans-serif; padding: 40px; }
        .header { text-align: center; margin-bottom: 30px; border-bottom: 3px solid #003366; padding-bottom: 20px; }
        .header h1 { color: #003366; margin: 0; }
        .header p { color: #666; margin: 5px 0; }
        .record { page-break-inside: avoid; margin-bottom: 30px; border: 1px solid #ddd; padding: 20px; border-radius: 8px; }
        .record-header { background: #003366; color: white; padding: 10px; margin: -20px -20px 15px -20px; border-radius: 8px 8px 0 0; }
        .record-meta { display: flex; justify-content: space-between; margin-bottom: 10px; }
        .status { display: inline-block; padding: 4px 12px; border-radius: 4px; font-weight: bold; }
        .status-approved { background: #d4edda; color: #155724; }
        .status-pending { background: #fff3cd; color: #856404; }
        .status-flagged { background: #f8d7da; color: #721c24; }
        .status-denied { background: #f8d7da; color: #721c24; }
        .image-container { margin: 15px 0; text-align: center; }
        .image-container img { max-width: 400px; border: 1px solid #ddd; border-radius: 8px; }
        .footer { margin-top: 40px; text-align: center; color: #666; font-size: 12px; border-top: 1px solid #ddd; padding-top: 20px; }
    </style>
</head>
<body>
    <div class="header">
        <h1>${companyName}</h1>
        <h2>${reportType.replace(/-/g, ' ').toUpperCase()} REPORT</h2>
        <p>Generated: ${new Date().toLocaleString()}</p>
        <p>Total Records: ${filtered.length} | Date Range: ${this.getDateRange(filtered)}</p>
    </div>
`;

        filtered.forEach((record, index) => {
            pdfContent += `
    <div class="record">
        <div class="record-header">
            <strong>Record #${index + 1}</strong> - ${record.worker}
        </div>
        <div class="record-meta">
            <div>
                ${record.site ? `<strong>Site:</strong> ${record.site}<br>` : ''}
                ${includeTimestamps ? `<strong>Timestamp:</strong> ${new Date(record.timestamp).toLocaleString()}<br>` : ''}
                ${record.reviewedBy ? `<strong>Reviewed By:</strong> ${record.reviewedBy}<br>` : ''}
            </div>
            <div>
                <span class="status status-${record.status}">${record.status.toUpperCase()}</span>
            </div>
        </div>
        ${includeNotes && record.notes ? `<div><strong>Notes:</strong> ${record.notes}</div>` : ''}
        ${includeImages && record.photo ? `
        <div class="image-container">
            <img src="${record.photo}" alt="PPE Submission Photo">
        </div>
        ` : ''}
        ${includeSignatures && record.signature ? `
        <div class="image-container">
            <img src="${record.signature}" alt="Employee Signature" style="max-width: 200px;">
        </div>
        ` : ''}
    </div>
`;
        });

        pdfContent += `
    <div class="footer">
        <p>This is an OSHA-compliant documentation report generated by PPE Vault.</p>
        <p>All records include timestamps, employee information, and photographic evidence as required.</p>
    </div>
</body>
</html>
`;

        // Open in new window for printing/saving as PDF
        const printWindow = window.open('', '_blank');
        printWindow.document.write(pdfContent);
        printWindow.document.close();
        
        // Trigger print dialog
        setTimeout(() => {
            printWindow.print();
        }, 500);

        // Update export stats
        const currentCount = parseInt(localStorage.getItem('exportCount') || '0');
        localStorage.setItem('exportCount', (currentCount + 1).toString());
        localStorage.setItem('lastExportDate', new Date().toISOString());
        
        // Reload history to update stats
        this.loadHistory();
        
        console.log('✅ PDF generated with', filtered.length, 'records');
    }

    getDateRange(submissions) {
        if (submissions.length === 0) return 'N/A';
        const dates = submissions.map(s => new Date(s.timestamp)).sort((a, b) => a - b);
        return `${dates[0].toLocaleDateString()} - ${dates[dates.length - 1].toLocaleDateString()}`;
    }

    updateComplianceSummary() {
        const siteFilter = document.getElementById('complianceSiteFilter')?.value;
        const employeeFilter = document.getElementById('complianceEmployeeFilter')?.value;
        
        let filtered = this.submissions;
        
        // Apply filters
        if (siteFilter && siteFilter !== 'all') {
            filtered = filtered.filter(s => s.site === siteFilter);
        }
        if (employeeFilter && employeeFilter !== 'all') {
            filtered = filtered.filter(s => s.worker === employeeFilter);
        }
        
        // Calculate compliance metrics
        const total = filtered.length;
        const approved = filtered.filter(s => s.status === 'approved').length;
        const flagged = filtered.filter(s => s.status === 'flagged' || s.status === 'denied').length;
        const complianceRate = total > 0 ? Math.round((approved / total) * 100) : 0;
        
        // Update stats
        const complianceRateEl = document.getElementById('complianceRate');
        const totalSubmissionsEl = document.getElementById('totalSubmissions');
        const flaggedSubmissionsEl = document.getElementById('flaggedSubmissions');
        
        if (complianceRateEl) complianceRateEl.textContent = complianceRate + '%';
        if (totalSubmissionsEl) totalSubmissionsEl.textContent = total;
        if (flaggedSubmissionsEl) flaggedSubmissionsEl.textContent = flagged;
        
        // Display detailed breakdown
        const detailsEl = document.getElementById('complianceDetails');
        if (detailsEl) {
            if (total === 0) {
                detailsEl.innerHTML = '<p style="color: var(--text-secondary); text-align: center;">No data available for selected filters</p>';
            } else {
                // Group by employee or site depending on filters
                let groupedData = {};
                
                if (employeeFilter && employeeFilter !== 'all') {
                    // Group by site for specific employee
                    filtered.forEach(sub => {
                        const key = sub.site || 'Unknown Site';
                        if (!groupedData[key]) groupedData[key] = { approved: 0, total: 0 };
                        groupedData[key].total++;
                        if (sub.status === 'approved') groupedData[key].approved++;
                    });
                } else if (siteFilter && siteFilter !== 'all') {
                    // Group by employee for specific site
                    filtered.forEach(sub => {
                        const key = sub.worker;
                        if (!groupedData[key]) groupedData[key] = { approved: 0, total: 0 };
                        groupedData[key].total++;
                        if (sub.status === 'approved') groupedData[key].approved++;
                    });
                } else {
                    // Group by site for all data
                    filtered.forEach(sub => {
                        const key = sub.site || 'Unknown Site';
                        if (!groupedData[key]) groupedData[key] = { approved: 0, total: 0 };
                        groupedData[key].total++;
                        if (sub.status === 'approved') groupedData[key].approved++;
                    });
                }
                
                detailsEl.innerHTML = Object.entries(groupedData).map(([key, data]) => {
                    const rate = Math.round((data.approved / data.total) * 100);
                    return `
                        <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px; border-bottom: 1px solid #dee2e6;">
                            <strong style="color: #003366;">${key}</strong>
                            <div style="display: flex; align-items: center; gap: 12px;">
                                <span style="color: var(--text-secondary);">${data.approved}/${data.total}</span>
                                <span style="color: ${rate >= 80 ? '#28a745' : rate >= 60 ? '#ffc107' : '#dc3545'}; font-weight: 600;">${rate}%</span>
                            </div>
                        </div>
                    `;
                }).join('');
            }
        }
    }

    exportOSHAReport(format) {
        const reportType = document.getElementById('historyReportType')?.value;
        const period = document.getElementById('historyReportPeriod')?.value;
        const includeImages = document.getElementById('includeImages')?.checked;
        const includeTimestamps = document.getElementById('includeTimestamps')?.checked;
        const includeSignatures = document.getElementById('includeSignatures')?.checked;
        
        // Get filtered date range
        let filtered = this.submissions;
        const now = new Date();
        
        switch(period) {
            case 'today':
                const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                filtered = filtered.filter(s => new Date(s.timestamp) >= today);
                break;
            case 'week':
                const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                filtered = filtered.filter(s => new Date(s.timestamp) >= weekAgo);
                break;
            case 'month':
                const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
                filtered = filtered.filter(s => new Date(s.timestamp) >= monthStart);
                break;
            case 'quarter':
                const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
                filtered = filtered.filter(s => new Date(s.timestamp) >= quarterStart);
                break;
            case 'year':
                const yearStart = new Date(now.getFullYear(), 0, 1);
                filtered = filtered.filter(s => new Date(s.timestamp) >= yearStart);
                break;
            case 'custom':
                const startDate = document.getElementById('historyStartDate')?.value;
                const endDate = document.getElementById('historyEndDate')?.value;
                if (startDate) {
                    filtered = filtered.filter(s => new Date(s.timestamp) >= new Date(startDate));
                }
                if (endDate) {
                    filtered = filtered.filter(s => new Date(s.timestamp) <= new Date(endDate + 'T23:59:59'));
                }
                break;
        }
        
        // Update export tracking
        const currentCount = parseInt(localStorage.getItem('exportCount') || '0');
        localStorage.setItem('exportCount', (currentCount + 1).toString());
        localStorage.setItem('lastExportDate', new Date().toISOString());
        
        // Count images
        const imageCount = includeImages ? filtered.filter(s => s.photo).length : 0;
        
        // Calculate compliance for report
        const total = filtered.length;
        const approved = filtered.filter(s => s.status === 'approved').length;
        const complianceRate = total > 0 ? Math.round((approved / total) * 100) : 0;
        
        // Generate report summary
        let reportSummary = `OSHA Report Generated\n\n`;
        reportSummary += `Report Type: ${reportType}\n`;
        reportSummary += `Format: ${format === 'pdf' ? 'PDF with embedded images' : 'ZIP package with separate image files'}\n`;
        reportSummary += `Period: ${period}\n`;
        reportSummary += `Total Records: ${total}\n`;
        reportSummary += `Compliance Rate: ${complianceRate}%\n`;
        reportSummary += `\nIncluded:\n`;
        reportSummary += includeImages ? `✓ ${imageCount} submission images\n` : `✗ Images not included\n`;
        reportSummary += includeTimestamps ? `✓ Timestamps and metadata\n` : `✗ Timestamps not included\n`;
        reportSummary += includeSignatures ? `✓ Employee signatures\n` : `✗ Signatures not included\n`;
        reportSummary += `\nIn production, this would generate:\n`;
        
        if (format === 'pdf') {
            reportSummary += `- Comprehensive PDF report with all compliance data\n`;
            if (includeImages) {
                reportSummary += `- Embedded images for each submission\n`;
            }
            reportSummary += `- OSHA-compliant formatting and headers\n`;
        } else {
            reportSummary += `- Main report file (PDF/Excel)\n`;
            if (includeImages) {
                reportSummary += `- /images/ folder with ${imageCount} submission photos\n`;
            }
            reportSummary += `- metadata.json with all timestamps and signatures\n`;
            reportSummary += `- Packaged as .zip file\n`;
        }
        
        alert(reportSummary);
        
        // Refresh stats to show updated export count
        this.loadHistory();
    }

    loadUsersList() {
        const allUsers = new Set();
        
        // Collect all unique users from submissions and audit logs
        this.submissions.forEach(sub => {
            allUsers.add(JSON.stringify({ name: sub.worker, role: 'worker' }));
            if (sub.reviewedBy) {
                allUsers.add(JSON.stringify({ name: sub.reviewedBy, role: 'supervisor' }));
            }
        });

        const logs = this.loadAuditLogs();
        logs.forEach(log => {
            allUsers.add(JSON.stringify({ name: log.user, role: log.role }));
        });

        const users = Array.from(allUsers).map(u => JSON.parse(u));
        const usersList = document.getElementById('usersList');

        if (users.length === 0) {
            usersList.innerHTML = '<p style="color: var(--text-secondary); text-align: center;">No users yet</p>';
        } else {
            usersList.innerHTML = users.map(user => {
                const userSubs = this.submissions.filter(s => s.worker === user.name || s.reviewedBy === user.name);
                return `
                    <div class="user-item">
                        <div class="user-details">
                            <span class="user-name">${user.name}</span>
                            <span class="user-role">${user.role.charAt(0).toUpperCase() + user.role.slice(1)}</span>
                        </div>
                        <div class="user-stats">
                            <div>${userSubs.length} submissions</div>
                        </div>
                    </div>
                `;
            }).join('');
        }
    }

    loadAdminSubmissions() {
        const status = document.getElementById('adminFilterStatus').value;
        const date = document.getElementById('adminFilterDate').value;

        let filtered = [...this.submissions];

        if (status !== 'all') {
            filtered = filtered.filter(s => s.status === status);
        }

        if (date) {
            const filterDate = new Date(date).toDateString();
            filtered = filtered.filter(s => {
                const subDate = new Date(s.timestamp).toDateString();
                return subDate === filterDate;
            });
        }

        const list = document.getElementById('adminSubmissionList');
        
        if (filtered.length === 0) {
            list.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 40px;">No submissions found</p>';
            return;
        }

        list.innerHTML = filtered.map(sub => `
            <div class="submission-card">
                <img src="${sub.finalPhoto || sub.imageData || ''}" class="submission-image" alt="PPE submission">
                <div class="submission-info">
                    <div class="submission-header">
                        <span class="submission-worker">${sub.worker}</span>
                        <span class="submission-status status-${sub.status}">${sub.status.toUpperCase()}</span>
                    </div>
                    <div class="submission-time">${this.formatDateTime(sub.timestamp)}</div>
                    <div class="submission-ppe">
                        ${sub.ppeItems.map(item => `<span class="ppe-badge">${this.formatPPEItem(item)}</span>`).join('')}
                    </div>
                    ${sub.aiEnabled ? `
                        <p style="font-size: 14px; color: var(--primary-color); margin-top: 8px;">
                            <strong>AI Compliance:</strong> ${sub.aiResults?.overall || 0}%
                        </p>
                    ` : ''}
                    ${sub.reviewedBy ? `
                        <p style="font-size: 14px; color: var(--text-secondary); margin-top: 4px;">
                            <strong>Reviewed by:</strong> ${sub.reviewedBy}
                        </p>
                    ` : ''}
                    <button class="btn btn-secondary" onclick="app.viewSubmission('${sub.id}')" style="margin-top: 12px; width: 100%;">
                        View Details
                    </button>
                </div>
            </div>
        `).join('');
    }

    loadAuditLog() {
        const action = document.getElementById('auditFilterAction').value;
        const date = document.getElementById('auditFilterDate').value;

        let logs = this.loadAuditLogs();

        if (action !== 'all') {
            logs = logs.filter(log => log.action === action);
        }

        if (date) {
            const filterDate = new Date(date).toDateString();
            logs = logs.filter(log => {
                const logDate = new Date(log.timestamp).toDateString();
                return logDate === filterDate;
            });
        }

        const list = document.getElementById('auditLogList');

        if (logs.length === 0) {
            list.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 40px;">No audit logs found</p>';
        } else {
            list.innerHTML = logs.reverse().map(log => `
                <div class="audit-item">
                    <div class="audit-header">
                        <span class="audit-action action-${log.action.toLowerCase()}">${log.action}</span>
                        <span style="font-size: 12px; color: var(--text-secondary);">${this.formatDateTime(log.timestamp)}</span>
                    </div>
                    <div class="audit-details">
                        <strong>${log.user}</strong> (${log.role}) ${this.getActionText(log.action)}
                        ${log.worker ? ` for <strong>${log.worker}</strong>` : ''}
                        ${log.notes ? `<br><em>"${log.notes}"</em>` : ''}
                    </div>
                </div>
            `).join('');
        }
    }

    updateAdminStats() {
        const allUsers = new Set();
        this.submissions.forEach(sub => {
            allUsers.add(sub.worker);
            if (sub.reviewedBy) allUsers.add(sub.reviewedBy);
        });

        const pending = this.submissions.filter(s => s.status === 'pending').length;
        const reviewed = this.submissions.filter(s => s.status !== 'pending');
        const approved = reviewed.filter(s => s.status === 'approved').length;
        const compliance = reviewed.length > 0 ? Math.round((approved / reviewed.length) * 100) : 100;

        document.getElementById('totalUsers').textContent = allUsers.size;
        document.getElementById('totalSubmissions').textContent = this.submissions.length;
        document.getElementById('adminPendingCount').textContent = pending;
        document.getElementById('adminComplianceRate').textContent = compliance + '%';
    }

    clearAllData() {
        if (!confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
            return;
        }

        if (!confirm('This will delete ALL submissions and audit logs. Are you absolutely sure?')) {
            return;
        }

        localStorage.removeItem('snapSafeSubmissions');
        localStorage.removeItem('snapSafeAuditLogs');
        this.submissions = [];
        
        this.showToast('All data has been cleared', 'success');
        this.loadAdminTab('overview');
    }

    formatTimeAgo(timestamp) {
        const seconds = Math.floor((new Date() - new Date(timestamp)) / 1000);
        
        if (seconds < 60) return 'just now';
        if (seconds < 3600) return Math.floor(seconds / 60) + 'm ago';
        if (seconds < 86400) return Math.floor(seconds / 3600) + 'h ago';
        return Math.floor(seconds / 86400) + 'd ago';
    }

    // ==================== MODAL ====================
    setupModal() {
        const modal = document.getElementById('reviewModal');
        const closeBtn = modal.querySelector('.modal-close');
        const approveBtn = document.getElementById('approveBtn');
        const denyBtn = document.getElementById('denyBtn');

        closeBtn.addEventListener('click', () => this.hideModal());
        approveBtn.addEventListener('click', () => this.approveSubmission());
        denyBtn.addEventListener('click', () => this.denySubmission());

        // Close modal when clicking outside
        modal.addEventListener('click', (e) => {
            if (e.target === modal) this.hideModal();
        });
    }

    showModal() {
        document.getElementById('reviewModal').classList.add('active');
        document.getElementById('approveBtn').style.display = 'inline-flex';
        document.getElementById('denyBtn').style.display = 'inline-flex';
        document.getElementById('supervisorNotes').disabled = false;
    }

    hideModal() {
        document.getElementById('reviewModal').classList.remove('active');
        this.currentSubmissionId = null;
    }

    // ==================== AUDIT LOGGING ====================
    logAuditEvent(action, submission) {
        const auditLogs = this.loadAuditLogs();
        
        const logEntry = {
            id: Date.now().toString(),
            timestamp: new Date().toISOString(),
            action: action,
            user: this.currentUser,
            role: this.currentRole,
            submissionId: submission.id,
            worker: submission.worker,
            status: submission.status,
            ppeItems: submission.ppeItems,
            aiEnabled: submission.aiEnabled,
            aiCompliance: submission.aiResults?.overall || null,
            notes: submission.supervisorNotes || submission.notes
        };

        auditLogs.push(logEntry);
        localStorage.setItem('snapSafeAuditLogs', JSON.stringify(auditLogs));
    }

    loadAuditLogs() {
        const logs = localStorage.getItem('snapSafeAuditLogs');
        return logs ? JSON.parse(logs) : [];
    }

    exportLogs() {
        const logs = this.loadAuditLogs();
        const submissions = this.submissions;

        // Generate comprehensive audit report
        const report = {
            generatedAt: new Date().toISOString(),
            generatedBy: this.currentUser,
            reportType: 'PPE Compliance Audit Report',
            summary: {
                totalSubmissions: submissions.length,
                pendingReviews: submissions.filter(s => s.status === 'pending').length,
                approved: submissions.filter(s => s.status === 'approved').length,
                denied: submissions.filter(s => s.status === 'denied').length,
                complianceRate: this.calculateComplianceRate(submissions)
            },
            submissions: submissions.map(s => ({
                id: s.id,
                worker: s.worker,
                timestamp: s.timestamp,
                status: s.status,
                ppeItems: s.ppeItems,
                aiEnabled: s.aiEnabled,
                aiCompliance: s.aiResults?.overall || null,
                notes: s.notes,
                reviewedBy: s.reviewedBy,
                reviewedAt: s.reviewedAt,
                supervisorNotes: s.supervisorNotes
            })),
            auditLog: logs
        };

        // Create downloadable JSON file
        const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `snapsafe-audit-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        this.showToast('Audit log exported successfully', 'success');
        
        // Also generate CSV for easier viewing
        this.exportCSV(submissions);
    }

    exportCSV(submissions) {
        const headers = ['ID', 'Worker', 'Date/Time', 'Status', 'PPE Items', 'AI Enabled', 'AI Compliance %', 'Reviewed By', 'Notes'];
        
        const rows = submissions.map(s => [
            s.id,
            s.worker,
            this.formatDateTime(s.timestamp),
            s.status,
            s.ppeItems.join('; '),
            s.aiEnabled ? 'Yes' : 'No',
            s.aiResults?.overall || 'N/A',
            s.reviewedBy || 'Pending',
            (s.supervisorNotes || s.notes || '').replace(/[\n\r]/g, ' ')
        ]);

        const csv = [headers, ...rows]
            .map(row => row.map(cell => `"${cell}"`).join(','))
            .join('\n');

        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `snapsafe-submissions-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // ==================== SHARE WITH EMPLOYER ====================
    shareWithEmployer() {
        const submissions = this.submissions;
        
        // Store data in localStorage for viewer page
        localStorage.setItem('snapSafeViewerData', JSON.stringify(submissions));
        
        // Generate shareable link with encoded data
        const dataStr = JSON.stringify(submissions);
        const encodedData = btoa(dataStr);
        
        // Create shareable URL
        const baseUrl = window.location.origin + window.location.pathname.replace('index.html', '');
        const shareUrl = `${baseUrl}viewer.html?data=${encodedData}`;
        
        // Copy to clipboard
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(shareUrl).then(() => {
                this.showToast('Share link copied to clipboard!', 'success');
            }).catch(err => {
                this.showShareLinkModal(shareUrl);
            });
        } else {
            this.showShareLinkModal(shareUrl);
        }
        
        // Also open the viewer in a new tab
        window.open(shareUrl, '_blank');
    }

    showShareLinkModal(url) {
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <h2 style="margin-bottom: 20px;">Share Compliance Data</h2>
                <p style="margin-bottom: 15px; color: #666;">
                    Share this link with employers to give them read-only access to compliance data:
                </p>
                <div style="background: #f5f5f5; padding: 15px; border-radius: 8px; margin-bottom: 20px; word-break: break-all; font-family: monospace; font-size: 12px;">
                    ${url}
                </div>
                <div style="display: flex; gap: 10px; justify-content: flex-end;">
                    <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">Close</button>
                    <button class="btn btn-primary" onclick="
                        const textarea = document.createElement('textarea');
                        textarea.value = '${url}';
                        document.body.appendChild(textarea);
                        textarea.select();
                        document.execCommand('copy');
                        document.body.removeChild(textarea);
                        this.textContent = 'Copied!';
                        setTimeout(() => this.closest('.modal').remove(), 1500);
                    ">Copy Link</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    quickShareWithEmployer() {
        // Quick share - just open viewer with current data
        const submissions = this.submissions;
        localStorage.setItem('snapSafeViewerData', JSON.stringify(submissions));
        
        const baseUrl = window.location.origin + window.location.pathname.replace('index.html', '');
        const viewerUrl = `${baseUrl}viewer.html`;
        
        window.open(viewerUrl, '_blank');
        this.showToast('Viewer opened in new tab', 'success');
    }

    calculateComplianceRate(submissions) {
        const reviewed = submissions.filter(s => s.status !== 'pending');
        if (reviewed.length === 0) return '100%';
        
        const approved = reviewed.filter(s => s.status === 'approved').length;
        return Math.round((approved / reviewed.length) * 100) + '%';
    }

    // ==================== UTILITY FUNCTIONS ====================
    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        document.getElementById(screenId).classList.add('active');

        if (screenId === 'workerScreen') {
            this.loadPPEPhotoWorkflow();
            this.loadWorkerHistory();
            // Setup signature canvas when screen is shown
            this.setupSignature();
        } else if (screenId === 'supervisorScreen') {
            this.loadSubmissionList();
        } else if (screenId === 'adminScreen') {
            this.updateAdminStats();
            this.loadAdminOverview();
        }
    }

    calculateUserStrikes(userName) {
        const userSubmissions = this.submissions.filter(s => s.worker === userName);
        
        // Count denied submissions
        const deniedCount = userSubmissions.filter(s => s.status === 'denied').length;
        
        // Group submissions by date
        const groupedByDate = {};
        userSubmissions.forEach(sub => {
            const date = new Date(sub.timestamp).toDateString();
            if (!groupedByDate[date]) {
                groupedByDate[date] = { checkIn: null, checkOut: null };
            }
            if (sub.checkType === 'check-in') {
                groupedByDate[date].checkIn = sub;
            } else if (sub.checkType === 'check-out') {
                groupedByDate[date].checkOut = sub;
            }
        });
        
        // Count missing check-outs
        let missingCheckoutCount = 0;
        Object.keys(groupedByDate).forEach(date => {
            const { checkIn, checkOut } = groupedByDate[date];
            if (checkIn && !checkOut && new Date(date) < new Date(new Date().toDateString())) {
                missingCheckoutCount++;
            }
        });
        
        // Count missing check-ins
        let missingCheckinCount = 0;
        Object.keys(groupedByDate).forEach(date => {
            const { checkIn, checkOut } = groupedByDate[date];
            if (checkOut && !checkIn && new Date(date) < new Date(new Date().toDateString())) {
                missingCheckinCount++;
            }
        });
        
        const totalStrikes = deniedCount + missingCheckoutCount + missingCheckinCount;
        const maxStrikes = 5;
        
        return { totalStrikes, maxStrikes };
    }

    updateUserInfo() {
        if (this.currentRole === 'worker') {
            const displayName = this.currentUserId ? `${this.currentUserName} (ID: ${this.currentUserId})` : this.currentUserName || this.currentUser;
            document.getElementById('workerName').textContent = displayName;
        } else if (this.currentRole === 'supervisor') {
            const displayName = this.currentUserName || this.currentUser;
            document.getElementById('supervisorName').textContent = displayName;
        } else if (this.currentRole === 'admin') {
            const displayName = this.currentUserName || this.currentUser;
            document.getElementById('adminName').textContent = displayName;
        }
    }

    updateTime() {
        const timeElement = document.getElementById('workerTime');
        if (timeElement) {
            timeElement.textContent = new Date().toLocaleTimeString();
        }
    }

    showToast(message, type = 'info') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = `toast ${type} show`;
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    formatDateTime(timestamp) {
        const date = new Date(timestamp);
        return date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
    }

    formatPPEItem(item) {
        const names = {
            'hard-hat': 'Hard Hat',
            'safety-vest': 'Safety Vest',
            'safety-glasses': 'Safety Glasses',
            'gloves': 'Gloves',
            'safety-boots': 'Safety Boots',
            'full-ppe-photo': 'Full PPE Photo'
        };
        return names[item] || item;
    }

    // Supervisor tab navigation
    showSupervisorTab(tab) {
        const detailView = document.getElementById('supervisorDetailView');
        const configView = document.getElementById('supervisorConfigView');
        const adminPanel = document.getElementById('supervisorAdminPanel');
        const taskGrid = document.querySelector('#supervisorScreen .admin-task-grid');
        
        if (taskGrid) {
            taskGrid.style.display = 'none';
        }

        // Handle configuration tab separately
        if (tab === 'configuration') {
            if (configView && detailView && adminPanel) {
                configView.style.display = 'block';
                detailView.style.display = 'none';
                if (adminPanel) adminPanel.style.display = 'none';
            }
            this.initializeConfigurationTab();
            return;
        }

        // Handle analytics and history tabs with admin panel
        if (tab === 'analytics' || tab === 'history') {
            if (adminPanel && detailView && configView) {
                adminPanel.style.display = 'block';
                detailView.style.display = 'none';
                configView.style.display = 'none';
            }
            
            // Switch to the appropriate tab using the new card-based system
            this.switchSupervisorTab(tab);
            return;
        }

        // Handle submission-related tabs
        if (detailView && configView && adminPanel) {
            detailView.style.display = 'block';
            configView.style.display = 'none';
            if (adminPanel) adminPanel.style.display = 'none';
        }

        // Update filter based on tab
        const filterStatus = document.getElementById('filterStatus');
        if (filterStatus) {
            switch(tab) {
                case 'pending':
                    filterStatus.value = 'pending';
                    break;
                case 'flagged':
                    filterStatus.value = 'flagged';
                    break;
                case 'today':
                    filterStatus.value = 'all';
                    // Set today's date
                    const filterDate = document.getElementById('filterDate');
                    if (filterDate) {
                        filterDate.value = new Date().toISOString().split('T')[0];
                    }
                    break;
                default:
                    filterStatus.value = 'all';
            }
        }

        this.filterSubmissions();
    }

    hideSupervisorDetail() {
        const detailView = document.getElementById('supervisorDetailView');
        const configView = document.getElementById('supervisorConfigView');
        const adminPanel = document.getElementById('supervisorAdminPanel');
        const taskGrid = document.querySelector('#supervisorScreen .admin-task-grid');
        
        if (taskGrid) {
            taskGrid.style.display = 'grid';
        }
        if (detailView) {
            detailView.style.display = 'none';
        }
        if (configView) {
            configView.style.display = 'none';
        }
        if (adminPanel) {
            adminPanel.style.display = 'none';
        }
    }

    // Initialize Configuration Tab
    initializeConfigurationTab() {
        // Load initial data
        this.loadEmployees();
        this.loadSites();
        this.setupSiteHandlers();
        this.setupPPEHandlers();
        this.setupEmployeeHandlers();
        this.setupAIHandlers();
        this.loadAISettings();
        
        // In demo mode, auto-expand Employees section and Current Employees sub-tab
        const isDemoMode = localStorage.getItem('isDemoMode') === 'true';
        if (isDemoMode) {
            setTimeout(() => {
                // Open Employees accordion
                const employeesAccordion = document.querySelector(`[onclick*="employees"]`)?.closest('.config-accordion-item');
                if (employeesAccordion) {
                    employeesAccordion.classList.add('active');
                }
                
                // Open Current Employees sub-tab
                const currentEmployeesTab = document.getElementById('currentEmployeesContent')?.closest('.sub-tab-item');
                if (currentEmployeesTab) {
                    currentEmployeesTab.classList.add('active');
                }
            }, 100);
        }
    }

    toggleConfigSection(sectionName) {
        const item = document.querySelector(`[onclick*="${sectionName}"]`)?.closest('.config-accordion-item');
        
        if (!item) return;
        
        const wasActive = item.classList.contains('active');
        
        // Close all sections
        document.querySelectorAll('.config-accordion-item').forEach(accItem => {
            accItem.classList.remove('active');
        });
        
        // Open clicked section if it wasn't already active
        if (!wasActive) {
            item.classList.add('active');
            
            // Load data for specific sections
            if (sectionName === 'ppe') {
                this.updatePPESiteDropdown();
            } else if (sectionName === 'employees') {
                this.updateEmployeeSiteDropdown();
            }
        }
    }

    switchConfigTab(tabName) {
        // Deprecated - now using accordion, but keeping for compatibility
        this.toggleConfigSection(tabName);
    }

    // Sites Management
    setupSiteHandlers() {
        const addSiteBtn = document.getElementById('addSiteBtn');
        if (addSiteBtn) {
            addSiteBtn.addEventListener('click', () => this.addSite());
        }
    }

    async loadSites() {
        const companyCode = localStorage.getItem('companyCode');
        if (!companyCode) {
            console.log('No company code found');
            return;
        }

        const sitesList = document.getElementById('sitesList');
        if (!sitesList) return;

        // Check if we're in demo mode
        const isDemoMode = localStorage.getItem('isDemoMode') === 'true';

        try {
            // Check if Firebase is available
            if (!window.firebaseService || !window.firebaseService.db) {
                console.log('Firebase not available');
                // Only load demo data if in demo mode
                if (isDemoMode) {
                    this.loadDemoSites();
                } else {
                    sitesList.innerHTML = '<p style="color: #999; text-align: center; padding: 40px;">Unable to load sites. Please check your connection.</p>';
                }
                return;
            }

            const sitesSnapshot = await window.firebaseService.db
                .collection('companies')
                .doc(companyCode)
                .collection('sites')
                .get();

            if (sitesSnapshot.empty) {
                // Add default sample sites for new companies
                await this.createDefaultSites(companyCode);
                // Reload after creating defaults
                this.loadSites();
                return;
            }

            sitesList.innerHTML = '';
            sitesSnapshot.forEach(doc => {
                const site = doc.data();
                this.renderSiteItem(doc.id, site);
            });
        } catch (error) {
            console.error('Error loading sites:', error);
            // Only fallback to demo if in demo mode
            if (isDemoMode) {
                this.loadDemoSites();
            } else {
                sitesList.innerHTML = '<p style="color: #999; text-align: center; padding: 40px;">No sites found.</p>';
            }
        }
    }

    loadDemoSites() {
        console.log('🏢 Loading demo sites...');
        const sitesList = document.getElementById('sitesList');
        if (!sitesList) {
            console.log('❌ sitesList element not found');
            return;
        }

        // Get demo sites from localStorage
        let demoSites = localStorage.getItem('demoSites');
        
        if (!demoSites) {
            console.log('⚠️ No demo sites found, creating now...');
            this.createDemoData();
            demoSites = localStorage.getItem('demoSites');
        }
        
        demoSites = JSON.parse(demoSites);
        console.log('✅ Demo sites:', demoSites.length);

        // Render demo sites
        sitesList.innerHTML = '';
        demoSites.forEach(site => {
            this.renderSiteItem(site.id, site);
        });
        
        console.log('✅ Demo sites rendered');
    }

    async createDefaultSites(companyCode) {
        const defaultSites = [
            {
                name: 'Main Warehouse',
                address: '123 Industrial Blvd, City, State 12345',
                createdAt: new Date().toISOString(),
                requiredPPE: ['Hard Hat', 'Safety Glasses', 'Steel Toe Boots', 'High-Vis Vest'],
                customPPE: ['Loading Dock Vest'],
                siteCode: this.generateSiteCode()
            },
            {
                name: 'Construction Site A',
                address: '456 Building Ave, City, State 12345',
                createdAt: new Date().toISOString(),
                requiredPPE: ['Hard Hat', 'Safety Glasses', 'Steel Toe Boots', 'High-Vis Vest', 'Gloves', 'Fall Protection'],
                customPPE: ['Harness', 'Tool Belt'],
                siteCode: this.generateSiteCode()
            },
            {
                name: 'Manufacturing Floor',
                address: '789 Factory Road, City, State 12345',
                createdAt: new Date().toISOString(),
                requiredPPE: ['Safety Glasses', 'Ear Protection', 'Steel Toe Boots', 'Gloves'],
                customPPE: ['Machine Guard Key', 'Cut-Resistant Sleeves'],
                siteCode: this.generateSiteCode()
            }
        ];

        try {
            const batch = window.firebaseService.db.batch();
            const sitesRef = window.firebaseService.db
                .collection('companies')
                .doc(companyCode)
                .collection('sites');

            defaultSites.forEach(site => {
                const newSiteRef = sitesRef.doc();
                batch.set(newSiteRef, site);
            });

            await batch.commit();
            console.log('Default sites created successfully');
        } catch (error) {
            console.error('Error creating default sites:', error);
        }
    }

    generateSiteCode() {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Excluding similar looking characters
        let code = 'SITE-';
        for (let i = 0; i < 6; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return code;
    }

    generateEmployeeCode() {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let code = 'EMP-';
        for (let i = 0; i < 6; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return code;
    }

    renderSiteItem(siteId, site) {
        const sitesList = document.getElementById('sitesList');
        if (!sitesList) return;

        const siteDiv = document.createElement('div');
        siteDiv.className = 'site-item';
        siteDiv.innerHTML = `
            <div class="site-info">
                <h4>${site.name}</h4>
                ${site.address ? `<p>${site.address}</p>` : '<p style="color: #999;">No address specified</p>'}
                <p style="font-family: monospace; color: #2196F3; font-weight: 600; margin-top: 4px;">🔑 Site Code: ${site.siteCode || 'N/A'}</p>
            </div>
            <div class="site-actions">
                <button class="site-edit-btn" onclick="app.editSite('${siteId}')">Edit</button>
                <button class="site-delete-btn" onclick="app.deleteSite('${siteId}', '${site.name}')">Delete</button>
            </div>
        `;
        sitesList.appendChild(siteDiv);
    }

    async addSite() {
        const nameInput = document.getElementById('newSiteName');
        const addressInput = document.getElementById('newSiteAddress');
        
        if (!nameInput) return;
        
        const name = nameInput.value.trim();
        if (!name) {
            this.showToast('Please enter a site name', 'error');
            return;
        }

        const companyCode = localStorage.getItem('companyCode');
        if (!companyCode) {
            this.showToast('No company code found', 'error');
            return;
        }

        try {
            const siteData = {
                name,
                address: addressInput?.value.trim() || '',
                siteCode: this.generateSiteCode(),
                createdAt: new Date().toISOString()
            };

            const docRef = await window.firebaseService.db
                .collection('companies')
                .doc(companyCode)
                .collection('sites')
                .add(siteData);

            this.renderSiteItem(docRef.id, siteData);
            nameInput.value = '';
            if (addressInput) addressInput.value = '';
            this.showToast('Site added successfully', 'success');
        } catch (error) {
            console.error('Error adding site:', error);
            this.showToast('Failed to add site', 'error');
        }
    }

    async deleteSite(siteId, siteName) {
        if (!confirm(`Are you sure you want to delete "${siteName}"?`)) return;

        const companyCode = localStorage.getItem('companyCode');
        if (!companyCode) return;

        try {
            await window.firebaseService.db
                .collection('companies')
                .doc(companyCode)
                .collection('sites')
                .doc(siteId)
                .delete();

            this.loadSites();
            this.showToast('Site deleted successfully', 'success');
        } catch (error) {
            console.error('Error deleting site:', error);
            this.showToast('Failed to delete site', 'error');
        }
    }

    // PPE Requirements Management
    setupPPEHandlers() {
        const ppeSelectSite = document.getElementById('ppeSelectSite');
        if (ppeSelectSite) {
            ppeSelectSite.addEventListener('change', (e) => {
                this.loadPPERequirements(e.target.value);
            });
        }

        const addCustomPPEBtn = document.getElementById('addCustomPPEBtn');
        if (addCustomPPEBtn) {
            addCustomPPEBtn.addEventListener('click', () => this.addCustomPPE());
        }

        const savePPEBtn = document.getElementById('savePPERequirementsBtn');
        if (savePPEBtn) {
            savePPEBtn.addEventListener('click', () => this.savePPERequirements());
        }
    }

    async updatePPESiteDropdown() {
        const companyCode = localStorage.getItem('companyCode');
        if (!companyCode) return;

        const dropdown = document.getElementById('ppeSelectSite');
        if (!dropdown) return;

        const isDemoMode = localStorage.getItem('isDemoMode') === 'true';

        try {
            dropdown.innerHTML = '<option value="">Choose a site...</option>';
            
            if (isDemoMode || !window.firebaseService || !window.firebaseService.db) {
                // Load demo sites for dropdown
                const demoSites = localStorage.getItem('demoSites');
                if (demoSites) {
                    const sites = JSON.parse(demoSites);
                    sites.forEach(site => {
                        const option = document.createElement('option');
                        option.value = site.id;
                        option.textContent = site.name;
                        dropdown.appendChild(option);
                    });
                }
            } else {
                const sitesSnapshot = await window.firebaseService.db
                    .collection('companies')
                    .doc(companyCode)
                    .collection('sites')
                    .get();

                sitesSnapshot.forEach(doc => {
                    const site = doc.data();
                    const option = document.createElement('option');
                    option.value = doc.id;
                    option.textContent = site.name;
                    dropdown.appendChild(option);
                });
            }
        } catch (error) {
            console.error('Error loading sites for PPE dropdown:', error);
        }
    }

    async loadPPERequirements(siteId) {
        const ppeSection = document.getElementById('ppeRequirementsSection');
        if (!ppeSection) return;

        if (!siteId) {
            ppeSection.style.display = 'none';
            return;
        }

        ppeSection.style.display = 'block';
        const companyCode = localStorage.getItem('companyCode');
        const isDemoMode = localStorage.getItem('isDemoMode') === 'true';

        try {
            let siteData;
            
            if (isDemoMode || !window.firebaseService || !window.firebaseService.db) {
                // Load from demo data
                const demoSites = localStorage.getItem('demoSites');
                if (demoSites) {
                    const sites = JSON.parse(demoSites);
                    const site = sites.find(s => s.id === siteId);
                    if (site) {
                        siteData = site;
                    }
                }
            } else {
                const siteDoc = await window.firebaseService.db
                    .collection('companies')
                    .doc(companyCode)
                    .collection('sites')
                    .doc(siteId)
                    .get();

                siteData = siteDoc.data();
            }

            const requiredPPE = siteData?.requiredPPE || [];
            const customPPE = siteData?.customPPE || [];

            // Update standard checkboxes
            document.querySelectorAll('.ppe-checkbox').forEach(checkbox => {
                checkbox.checked = requiredPPE.includes(checkbox.value);
            });

            // Render custom PPE
            this.renderCustomPPE(customPPE);
        } catch (error) {
            console.error('Error loading PPE requirements:', error);
        }
    }

    renderCustomPPE(customPPEArray) {
        const customPPEList = document.getElementById('customPPEList');
        if (!customPPEList) return;

        customPPEList.innerHTML = '';
        customPPEArray.forEach(item => {
            const tag = document.createElement('div');
            tag.className = 'custom-ppe-tag';
            tag.innerHTML = `
                <span>${item}</span>
                <button onclick="app.removeCustomPPE('${item}')" title="Remove">×</button>
            `;
            customPPEList.appendChild(tag);
        });
    }

    addCustomPPE() {
        const input = document.getElementById('customPPEInput');
        if (!input) return;

        const value = input.value.trim();
        if (!value) {
            this.showToast('Please enter a PPE item name', 'error');
            return;
        }

        const customPPEList = document.getElementById('customPPEList');
        if (!customPPEList) return;

        // Check if already exists
        const existingTags = Array.from(customPPEList.querySelectorAll('.custom-ppe-tag span'));
        if (existingTags.some(span => span.textContent === value)) {
            this.showToast('This item already exists', 'error');
            return;
        }

        // Add tag to UI
        const tag = document.createElement('div');
        tag.className = 'custom-ppe-tag';
        tag.innerHTML = `
            <span>${value}</span>
            <button onclick="app.removeCustomPPE('${value}')" title="Remove">×</button>
        `;
        customPPEList.appendChild(tag);

        input.value = '';
        this.showToast('Custom PPE added. Click "Save" to confirm.', 'info');
    }

    removeCustomPPE(itemName) {
        const customPPEList = document.getElementById('customPPEList');
        if (!customPPEList) return;

        const tags = customPPEList.querySelectorAll('.custom-ppe-tag');
        tags.forEach(tag => {
            if (tag.querySelector('span').textContent === itemName) {
                tag.remove();
            }
        });
    }

    async savePPERequirements() {
        const siteId = document.getElementById('ppeSelectSite')?.value;
        if (!siteId) {
            this.showToast('Please select a site', 'error');
            return;
        }

        const companyCode = localStorage.getItem('companyCode');
        if (!companyCode) return;

        // Get checked standard PPE
        const checkedBoxes = document.querySelectorAll('.ppe-checkbox:checked');
        const requiredPPE = Array.from(checkedBoxes).map(cb => cb.value);

        // Get custom PPE
        const customPPETags = document.querySelectorAll('#customPPEList .custom-ppe-tag span');
        const customPPE = Array.from(customPPETags).map(span => span.textContent);

        try {
            await window.firebaseService.db
                .collection('companies')
                .doc(companyCode)
                .collection('sites')
                .doc(siteId)
                .update({
                    requiredPPE,
                    customPPE,
                    updatedAt: new Date().toISOString()
                });

            this.showToast('PPE requirements saved successfully', 'success');
        } catch (error) {
            console.error('Error saving PPE requirements:', error);
            this.showToast('Failed to save PPE requirements', 'error');
        }
    }

    // Employee Management
    setupEmployeeHandlers() {
        const inviteBtn = document.getElementById('inviteEmployeeBtn');
        if (inviteBtn) {
            inviteBtn.addEventListener('click', () => this.addEmployee());
        }
        
        const generateCodeBtn = document.getElementById('generateEmployeeCodeBtn');
        if (generateCodeBtn) {
            generateCodeBtn.addEventListener('click', () => {
                document.getElementById('employeeCode').value = this.generateEmployeeCode();
            });
        }

        // Setup search functionality
        const searchInput = document.getElementById('employeeSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => this.searchEmployees(e.target.value));
        }
    }

    toggleEmployeeSubTab(tabName) {
        const tabMap = {
            'current': 'currentEmployeesContent',
            'new': 'newEmployeeContent'
        };
        
        const targetId = tabMap[tabName];
        const targetElement = document.getElementById(targetId);
        if (!targetElement) return;
        
        const subTabItem = targetElement.closest('.sub-tab-item');
        if (!subTabItem) return;
        
        const wasActive = subTabItem.classList.contains('active');
        
        // Close all sub-tabs
        document.querySelectorAll('.sub-tab-item').forEach(item => {
            item.classList.remove('active');
        });
        
        // Open clicked sub-tab if it wasn't already active
        if (!wasActive) {
            subTabItem.classList.add('active');
        }
    }

    searchEmployees(query) {
        const employeeItems = document.querySelectorAll('#employeesList .employee-item');
        const searchLower = query.toLowerCase().trim();
        
        if (!searchLower) {
            // Show all if search is empty
            employeeItems.forEach(item => {
                item.style.display = 'flex';
            });
            return;
        }
        
        employeeItems.forEach(item => {
            const text = item.textContent.toLowerCase();
            if (text.includes(searchLower)) {
                item.style.display = 'flex';
            } else {
                item.style.display = 'none';
            }
        });
    }

    async loadEmployees() {
        console.log('🔄 loadEmployees called');
        const companyCode = localStorage.getItem('companyCode');
        console.log('Company Code:', companyCode);
        
        if (!companyCode) {
            console.log('❌ No company code found');
            return;
        }

        const employeesList = document.getElementById('employeesList');
        if (!employeesList) {
            console.log('❌ employeesList element not found');
            return;
        }

        // Check if we're in demo mode
        const isDemoMode = localStorage.getItem('isDemoMode') === 'true';
        console.log('Demo Mode:', isDemoMode);

        try {
            // Check if Firebase is available
            if (!window.firebaseService || !window.firebaseService.db) {
                console.log('Firebase not available');
                // Only load demo data if in demo mode
                if (isDemoMode) {
                    console.log('Loading demo employees...');
                    this.loadDemoEmployees();
                } else {
                    employeesList.innerHTML = '<p style="color: #999; text-align: center; padding: 40px;">Unable to load employees. Please check your connection.</p>';
                }
                return;
            }

            const employeesSnapshot = await window.firebaseService.db
                .collection('companies')
                .doc(companyCode)
                .collection('employees')
                .get();

            if (employeesSnapshot.empty) {
                // Add default sample employees for new companies
                await this.createDefaultEmployees(companyCode);
                // Reload after creating defaults
                this.loadEmployees();
                return;
            }

            employeesList.innerHTML = '';
            employeesSnapshot.forEach(doc => {
                const employee = doc.data();
                this.renderEmployeeItem(doc.id, employee);
            });
        } catch (error) {
            console.error('Error loading employees:', error);
            // Only fallback to demo if in demo mode
            if (isDemoMode) {
                this.loadDemoEmployees();
            } else {
                employeesList.innerHTML = '<p style="color: #999; text-align: center; padding: 40px;">No employees found.</p>';
            }
        }
    }

    loadDemoEmployees() {
        console.log('📋 Loading demo employees...');
        const employeesList = document.getElementById('employeesList');
        if (!employeesList) {
            console.log('❌ employeesList element not found');
            return;
        }

        // Get demo employees from localStorage
        let demoEmployees = localStorage.getItem('demoEmployees');
        
        if (!demoEmployees) {
            console.log('⚠️ No demo employees found, creating now...');
            this.createDemoData();
            demoEmployees = localStorage.getItem('demoEmployees');
        }
        
        demoEmployees = JSON.parse(demoEmployees);
        console.log('✅ Demo employees:', demoEmployees.length);
        
        // Render demo employees
        employeesList.innerHTML = '';
        demoEmployees.forEach(employee => {
            this.renderEmployeeItem(employee.id, employee);
        });
        
        console.log('✅ Demo employees rendered');
    }

    async createDefaultEmployees(companyCode) {
        const defaultEmployees = [
            {
                name: 'Mike Johnson',
                email: 'mike.johnson@example.com',
                phone: '(555) 123-4567',
                siteId: '', // Will be assigned to first site
                role: 'worker',
                status: 'active',
                employeeCode: this.generateEmployeeCode(),
                createdAt: new Date().toISOString()
            },
            {
                name: 'Sarah Williams',
                email: 'sarah.williams@example.com',
                phone: '(555) 234-5678',
                siteId: '',
                role: 'worker',
                status: 'active',
                employeeCode: this.generateEmployeeCode(),
                createdAt: new Date().toISOString()
            },
            {
                name: 'David Martinez',
                email: 'david.martinez@example.com',
                phone: '(555) 345-6789',
                siteId: '',
                role: 'worker',
                status: 'active',
                employeeCode: this.generateEmployeeCode(),
                createdAt: new Date().toISOString()
            },
            {
                name: 'Emily Chen',
                email: 'emily.chen@example.com',
                phone: '(555) 456-7890',
                siteId: '',
                role: 'worker',
                status: 'active',
                employeeCode: this.generateEmployeeCode(),
                createdAt: new Date().toISOString()
            }
        ];

        try {
            // Get first site to assign employees to
            const sitesSnapshot = await window.firebaseService.db
                .collection('companies')
                .doc(companyCode)
                .collection('sites')
                .limit(1)
                .get();

            const firstSiteId = sitesSnapshot.empty ? '' : sitesSnapshot.docs[0].id;
            const siteData = sitesSnapshot.empty ? {} : sitesSnapshot.docs[0].data();
            const firstSiteName = siteData.name || 'Unassigned';
            const firstSiteCode = siteData.siteCode || '';

            const batch = window.firebaseService.db.batch();
            const employeesRef = window.firebaseService.db
                .collection('companies')
                .doc(companyCode)
                .collection('employees');

            defaultEmployees.forEach(employee => {
                employee.siteId = firstSiteId;
                employee.siteName = firstSiteName;
                employee.siteCode = firstSiteCode;
                const newEmployeeRef = employeesRef.doc();
                batch.set(newEmployeeRef, employee);
            });

            await batch.commit();
            console.log('Default employees created successfully');
        } catch (error) {
            console.error('Error creating default employees:', error);
        }
    }

    renderEmployeeItem(employeeId, employee) {
        const employeesList = document.getElementById('employeesList');
        if (!employeesList) return;

        // Handle both single site (legacy) and multiple sites format
        let sitesHTML = '';
        if (employee.sites && Array.isArray(employee.sites)) {
            // Multiple sites
            sitesHTML = employee.sites.map(site => `
                <span class="employee-badge">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                        <path d="M12 2L2 7v10c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-10-5z"/>
                    </svg>
                    ${site.siteName} (${site.siteCode})
                </span>
            `).join(' ');
        } else if (employee.siteName || employee.siteCode) {
            // Single site (legacy format)
            sitesHTML = `
                <span class="employee-badge">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                        <path d="M12 2L2 7v10c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-10-5z"/>
                    </svg>
                    ${employee.siteName || 'Unassigned'} ${employee.siteCode ? `(${employee.siteCode})` : ''}
                </span>
            `;
        } else {
            sitesHTML = `
                <span class="employee-badge">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                        <path d="M12 2L2 7v10c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-10-5z"/>
                    </svg>
                    Unassigned
                </span>
            `;
        }

        const employeeDiv = document.createElement('div');
        employeeDiv.className = 'employee-item';
        employeeDiv.innerHTML = `
            <div class="employee-info">
                <h4>${employee.name}</h4>
                <p>📧 ${employee.email}</p>
                ${employee.phone ? `<p>📱 ${employee.phone}</p>` : ''}
                <p style="font-family: monospace; color: #2196F3; font-weight: 600;">🔑 ${employee.employeeCode}</p>
                <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px;">
                    ${sitesHTML}
                </div>
            </div>
            <div class="employee-actions">
                <button class="employee-edit-btn" onclick="app.resendEmployeeCodes('${employeeId}', '${employee.name}')">Resend Codes</button>
                <button class="employee-delete-btn" onclick="app.deleteEmployee('${employeeId}', '${employee.name}')">Remove</button>
            </div>
        `;
        employeesList.appendChild(employeeDiv);
    }

    async addEmployee() {
        const nameInput = document.getElementById('employeeName');
        const employeeCodeInput = document.getElementById('employeeCode');
        const emailInput = document.getElementById('employeeEmail');
        const phoneInput = document.getElementById('employeePhone');
        const siteSelect = document.getElementById('employeeAssignSite');

        if (!nameInput || !emailInput || !employeeCodeInput) return;

        const name = nameInput.value.trim();
        const employeeCode = employeeCodeInput.value.trim();
        const email = emailInput.value.trim();
        const phone = phoneInput?.value.trim() || '';
        const siteId = siteSelect?.value || '';

        if (!name || !email || !employeeCode) {
            this.showToast('Please enter name, email, and employee code', 'error');
            return;
        }

        // Basic email validation
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            this.showToast('Please enter a valid email address', 'error');
            return;
        }

        const companyCode = localStorage.getItem('companyCode');
        if (!companyCode) return;

        try {
            // Check if employee code already exists
            const existingEmployee = await window.firebaseService.db
                .collection('companies')
                .doc(companyCode)
                .collection('employees')
                .where('employeeCode', '==', employeeCode)
                .get();

            if (!existingEmployee.empty) {
                this.showToast('Employee code already exists. Please use a different code.', 'error');
                return;
            }

            // Get site details if assigned
            let siteName = 'Unassigned';
            let siteCode = '';
            if (siteId) {
                const siteDoc = await window.firebaseService.db
                    .collection('companies')
                    .doc(companyCode)
                    .collection('sites')
                    .doc(siteId)
                    .get();
                
                if (siteDoc.exists) {
                    const siteData = siteDoc.data();
                    siteName = siteData.name;
                    siteCode = siteData.siteCode || '';
                }
            }

            const employeeData = {
                name,
                employeeCode,
                email,
                phone,
                siteId,
                siteName,
                siteCode,
                role: 'worker',
                status: 'pending', // Pending until they register
                createdAt: new Date().toISOString(),
                addedBy: this.currentUser?.email || 'unknown'
            };

            const docRef = await window.firebaseService.db
                .collection('companies')
                .doc(companyCode)
                .collection('employees')
                .add(employeeData);

            this.renderEmployeeItem(docRef.id, employeeData);
            
            // Send notification with codes
            await this.sendEmployeeInvitation(employeeData);
            
            // Clear form
            nameInput.value = '';
            employeeCodeInput.value = '';
            emailInput.value = '';
            if (phoneInput) phoneInput.value = '';
            if (siteSelect) siteSelect.value = '';

            this.showToast('Employee added! Codes sent via SMS.', 'success');

        } catch (error) {
            console.error('Error adding employee:', error);
            this.showToast('Failed to add employee', 'error');
        }
    }

    async sendEmployeeInvitation(employeeData) {
        const companyCode = localStorage.getItem('companyCode');
        
        // This will send SMS with company code and employee code
        const message = `Welcome to PPE Vault! Your registration codes:
Company Code: ${companyCode}
Employee Code: ${employeeData.employeeCode}
Site: ${employeeData.siteName || 'Unassigned'}

Use these codes to register at [app URL]`;

        console.log('SMS would be sent to:', employeeData.phone);
        console.log('Message:', message);
        
        // TODO: Integrate with Twilio or other SMS service
        // For now, we'll store the invitation in Firebase
        try {
            await window.firebaseService.db
                .collection('invitations')
                .add({
                    companyCode: companyCode,
                    employeeCode: employeeData.employeeCode,
                    siteCode: employeeData.siteCode,
                    name: employeeData.name,
                    email: employeeData.email,
                    phone: employeeData.phone,
                    sentAt: new Date().toISOString(),
                    status: 'sent'
                });
        } catch (error) {
            console.error('Error storing invitation:', error);
        }
    }

    async resendEmployeeCodes(employeeId, employeeName) {
        if (!confirm(`Resend registration codes to ${employeeName}?`)) return;

        const companyCode = localStorage.getItem('companyCode');
        if (!companyCode) return;

        try {
            const employeeDoc = await window.firebaseService.db
                .collection('companies')
                .doc(companyCode)
                .collection('employees')
                .doc(employeeId)
                .get();

            if (employeeDoc.exists) {
                const employeeData = employeeDoc.data();
                await this.sendEmployeeInvitation(employeeData);
                this.showToast('Codes resent successfully!', 'success');
            }
        } catch (error) {
            console.error('Error resending codes:', error);
            this.showToast('Failed to resend codes', 'error');
        }
    }

    async deleteEmployee(employeeId, employeeName) {
        if (!confirm(`Are you sure you want to remove "${employeeName}"?`)) return;

        const companyCode = localStorage.getItem('companyCode');
        if (!companyCode) return;

        try {
            await window.firebaseService.db
                .collection('companies')
                .doc(companyCode)
                .collection('employees')
                .doc(employeeId)
                .delete();

            this.loadEmployees();
            this.showToast('Employee removed successfully', 'success');
        } catch (error) {
            console.error('Error deleting employee:', error);
            this.showToast('Failed to remove employee', 'error');
        }
    }

    async editEmployee(employeeId) {
        // TODO: Implement edit functionality
        this.showToast('Edit functionality coming soon', 'info');
    }

    async updateEmployeeSiteDropdown() {
        const companyCode = localStorage.getItem('companyCode');
        if (!companyCode) return;

        const dropdown = document.getElementById('employeeAssignSite');
        if (!dropdown) return;

        const isDemoMode = localStorage.getItem('isDemoMode') === 'true';

        try {
            dropdown.innerHTML = '<option value="">Choose a site...</option>';
            
            if (isDemoMode || !window.firebaseService || !window.firebaseService.db) {
                // Load demo sites for dropdown
                const demoSites = localStorage.getItem('demoSites');
                if (demoSites) {
                    const sites = JSON.parse(demoSites);
                    sites.forEach(site => {
                        const option = document.createElement('option');
                        option.value = site.id;
                        option.textContent = site.name;
                        option.dataset.siteCode = site.siteCode;
                        dropdown.appendChild(option);
                    });
                }
            } else {
                const sitesSnapshot = await window.firebaseService.db
                    .collection('companies')
                    .doc(companyCode)
                    .collection('sites')
                    .get();

                sitesSnapshot.forEach(doc => {
                    const site = doc.data();
                    const option = document.createElement('option');
                    option.value = doc.id;
                    option.textContent = site.name;
                    dropdown.appendChild(option);
                });
            }
        } catch (error) {
            console.error('Error loading sites for employee dropdown:', error);
        }
    }

    // AI Detection Settings Management
    setupAIHandlers() {
        const aiToggle = document.getElementById('aiDetectionToggle');
        if (aiToggle) {
            aiToggle.addEventListener('change', (e) => this.toggleAIVisibility(e.target.checked));
        }

        const saveAIBtn = document.getElementById('saveAISettingsBtn');
        if (saveAIBtn) {
            saveAIBtn.addEventListener('click', () => this.saveAISettings());
        }
    }

    async loadAISettings() {
        const companyCode = localStorage.getItem('companyCode');
        if (!companyCode) return;

        const isDemoMode = localStorage.getItem('isDemoMode') === 'true';

        try {
            let settings;
            
            if (isDemoMode || !window.firebaseService || !window.firebaseService.db) {
                // Load from demo data
                const demoSettings = localStorage.getItem('demoAISettings');
                if (demoSettings) {
                    settings = JSON.parse(demoSettings);
                } else {
                    // Use defaults
                    settings = {
                        enabled: true,
                        autoFlag: true,
                        confidenceLevel: 'medium',
                        requireReview: true
                    };
                }
            } else {
                const settingsDoc = await window.firebaseService.db
                    .collection('companies')
                    .doc(companyCode)
                    .collection('settings')
                    .doc('ai')
                    .get();

                if (settingsDoc.exists) {
                    settings = settingsDoc.data();
                } else {
                    // Create default settings
                    await this.createDefaultAISettings(companyCode);
                    settings = {
                        enabled: true,
                        autoFlag: true,
                        confidenceLevel: 'medium',
                        requireReview: true
                    };
                }
            }
            
            // Set toggle values
            const aiToggle = document.getElementById('aiDetectionToggle');
            const autoFlagToggle = document.getElementById('aiAutoFlagToggle');
            const reviewToggle = document.getElementById('aiRequireReviewToggle');
            const confidenceLevel = document.getElementById('aiConfidenceLevel');
            
            if (aiToggle) aiToggle.checked = settings.enabled !== false;
            if (autoFlagToggle) autoFlagToggle.checked = settings.autoFlag !== false;
            if (reviewToggle) reviewToggle.checked = settings.requireReview !== false;
            if (confidenceLevel) confidenceLevel.value = settings.confidenceLevel || 'medium';
            
            // Update visibility
            this.toggleAIVisibility(settings.enabled !== false);
        } catch (error) {
            console.error('Error loading AI settings:', error);
        }
    }

    async createDefaultAISettings(companyCode) {
        const defaultSettings = {
            enabled: true,
            autoFlag: true,
            confidenceLevel: 'medium',
            requireReview: true,
            createdAt: new Date().toISOString()
        };

        try {
            await window.firebaseService.db
                .collection('companies')
                .doc(companyCode)
                .collection('settings')
                .doc('ai')
                .set(defaultSettings);
        } catch (error) {
            console.error('Error creating default AI settings:', error);
        }
    }

    toggleAIVisibility(enabled) {
        const settingsDetails = document.getElementById('aiSettingsDetails');
        const disabledMessage = document.getElementById('aiDisabledMessage');
        
        if (enabled) {
            settingsDetails.style.display = 'flex';
            disabledMessage.style.display = 'none';
        } else {
            settingsDetails.style.display = 'none';
            disabledMessage.style.display = 'block';
        }
    }

    async saveAISettings() {
        const companyCode = localStorage.getItem('companyCode');
        if (!companyCode) return;

        const settings = {
            enabled: document.getElementById('aiDetectionToggle').checked,
            autoFlag: document.getElementById('aiAutoFlagToggle').checked,
            confidenceLevel: document.getElementById('aiConfidenceLevel').value,
            requireReview: document.getElementById('aiRequireReviewToggle').checked,
            updatedAt: new Date().toISOString()
        };

        try {
            await window.firebaseService.db
                .collection('companies')
                .doc(companyCode)
                .collection('settings')
                .doc('ai')
                .set(settings, { merge: true });

            this.showToast('AI settings saved successfully', 'success');
        } catch (error) {
            console.error('Error saving AI settings:', error);
            this.showToast('Failed to save AI settings', 'error');
        }
    }

    // Admin tab navigation
    showAdminTab(tab) {
        // Hide task grid, show tabs
        const taskGrid = document.querySelector('#adminScreen .admin-task-grid');
        const tabs = document.querySelector('#adminScreen .admin-tabs');
        
        if (taskGrid && tabs) {
            taskGrid.style.display = 'none';
            tabs.style.display = 'flex';
        }

        // Deactivate all tabs and content
        document.querySelectorAll('#adminScreen .tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelectorAll('#adminScreen .tab-content').forEach(content => {
            content.classList.remove('active');
        });

        // Activate selected tab
        const tabBtn = document.querySelector(`#adminScreen .tab-btn[data-tab="${tab}"]`);
        const tabContent = document.getElementById(`${tab}Tab`);
        
        if (tabBtn) tabBtn.classList.add('active');
        if (tabContent) tabContent.classList.add('active');
    }

    loadSubmissions() {
        const data = localStorage.getItem('snapSafeSubmissions');
        return data ? JSON.parse(data) : [];
    }

    saveSubmissions() {
        try {
            console.log('💾 Saving submissions:', this.submissions.length);
            localStorage.setItem('snapSafeSubmissions', JSON.stringify(this.submissions));
            console.log('✅ Submissions saved successfully');
        } catch (error) {
            console.error('❌ Error saving submissions:', error);
            this.showToast('Error saving submission: ' + error.message, 'error');
        }
    }
}

// Initialize app when DOM is ready
let app;
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        try {
            console.log('🚀 Initializing PPE Vault App...');
            app = new PPEVaultApp();
            console.log('✅ App initialized successfully');
        } catch (error) {
            console.error('❌ Error initializing app:', error);
            alert('Error starting application: ' + error.message + '\n\nPlease refresh the page.');
        }
    });
} else {
    try {
        console.log('🚀 Initializing PPE Vault App (DOM already loaded)...');
        app = new PPEVaultApp();
        console.log('✅ App initialized successfully');
    } catch (error) {
        console.error('❌ Error initializing app:', error);
        alert('Error starting application: ' + error.message + '\n\nPlease refresh the page.');
    }
}
