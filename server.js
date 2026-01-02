/**
 * PPE Vault Secure Payment Server
 * Handles Stripe checkout sessions and webhooks with enterprise-grade security
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const admin = require('firebase-admin');

// Initialize Express
const app = express();
const PORT = process.env.PORT || 3000;

// Initialize Firebase Admin SDK
admin.initializeApp({
    credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
    })
});

const db = admin.firestore();

// Security Middleware
app.use(helmet()); // Sets security headers

// CORS Configuration - restrict in production
const corsOptions = {
    origin: process.env.NODE_ENV === 'production' 
        ? process.env.FRONTEND_URL 
        : '*', // Allow all in development
    methods: ['POST', 'GET'],
    credentials: true
};
app.use(cors(corsOptions));

// Rate Limiting - prevent abuse
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// Stripe webhook middleware (raw body needed for signature verification)
app.post('/webhook', express.raw({type: 'application/json'}), async (req, res) => {
    const sig = req.headers['stripe-signature'];
    let event;

    try {
        // Verify webhook signature for security
        event = stripe.webhooks.constructEvent(
            req.body, 
            sig, 
            process.env.STRIPE_WEBHOOK_SECRET
        );
    } catch (err) {
        console.error('Webhook signature verification failed:', err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Handle the event
    switch (event.type) {
        case 'checkout.session.completed':
            const session = event.data.object;
            await handleSuccessfulPayment(session);
            break;
        case 'payment_intent.payment_failed':
            const paymentIntent = event.data.object;
            console.error('Payment failed:', paymentIntent.id);
            break;
        default:
            console.log(`Unhandled event type ${event.type}`);
    }

    res.json({received: true});
});

// JSON body parser for other routes
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Create Checkout Session
app.post('/api/create-checkout-session', async (req, res) => {
    try {
        const { companyName, contactName, email, phone, employeeCount, plan, customYears } = req.body;

        // Input validation
        if (!companyName || !contactName || !email || !employeeCount || !plan) {
            return res.status(400).json({ 
                error: 'Missing required fields' 
            });
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ 
                error: 'Invalid email format' 
            });
        }

        // Validate employee count
        const empCount = parseInt(employeeCount);
        if (isNaN(empCount) || empCount < 1 || empCount > 10000) {
            return res.status(400).json({ 
                error: 'Invalid employee count (must be 1-10000)' 
            });
        }

        // Calculate pricing
        let pricePerEmployee;
        let storageDuration;
        
        switch(plan) {
            case '90-day':
                pricePerEmployee = 0.50;
                storageDuration = '90 days';
                break;
            case '1-year':
                pricePerEmployee = 1.00;
                storageDuration = '1 year';
                break;
            case 'custom':
                const years = parseInt(customYears) || 3;
                if (years < 1 || years > 10) {
                    return res.status(400).json({ 
                        error: 'Custom storage years must be 1-10' 
                    });
                }
                pricePerEmployee = 1.00 + ((years - 1) * 0.25);
                storageDuration = `${years} years`;
                break;
            default:
                return res.status(400).json({ 
                    error: 'Invalid plan selected' 
                });
        }

        const totalMonthly = pricePerEmployee * empCount;
        const totalInCents = Math.round(totalMonthly * 100); // Stripe uses cents

        // Create Stripe Checkout Session
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            mode: 'subscription',
            line_items: [{
                price_data: {
                    currency: 'usd',
                    product_data: {
                        name: 'PPE Vault Subscription',
                        description: `${storageDuration} storage for ${empCount} employees`,
                    },
                    unit_amount: totalInCents,
                    recurring: {
                        interval: 'month'
                    }
                },
                quantity: 1,
            }],
            customer_email: email,
            metadata: {
                companyName,
                contactName,
                phone: phone || '',
                employeeCount: empCount.toString(),
                plan,
                customYears: customYears || '',
                storageDuration
            },
            success_url: `${process.env.FRONTEND_URL}/payment-success.html?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.FRONTEND_URL}/payment.html?plan=${plan}${customYears ? '&years=' + customYears : ''}`,
        });

        res.json({ sessionId: session.id, url: session.url });

    } catch (error) {
        console.error('Error creating checkout session:', error);
        res.status(500).json({ 
            error: 'Failed to create checkout session',
            message: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// Retrieve session details (for success page)
app.get('/api/checkout-session/:sessionId', async (req, res) => {
    try {
        const session = await stripe.checkout.sessions.retrieve(req.params.sessionId);
        res.json({
            customerEmail: session.customer_email,
            paymentStatus: session.payment_status,
            metadata: session.metadata
        });
    } catch (error) {
        console.error('Error retrieving session:', error);
        res.status(500).json({ error: 'Failed to retrieve session' });
    }
});

/**
 * Handle successful payment - create company record in Firebase
 */
async function handleSuccessfulPayment(session) {
    try {
        const { companyName, contactName, phone, employeeCount, plan, storageDuration } = session.metadata;
        const email = session.customer_email;

        // Generate unique company code
        const companyCode = generateCompanyCode();

        // Create company record in Firestore
        const companyRef = db.collection('companies').doc(companyCode);
        await companyRef.set({
            companyCode,
            companyName,
            contactName,
            adminEmail: email,
            phone: phone || '',
            employeeCount: parseInt(employeeCount),
            plan,
            storageDuration,
            stripeCustomerId: session.customer,
            stripeSubscriptionId: session.subscription,
            status: 'active',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        console.log(`✅ Company created: ${companyCode} - ${companyName}`);

        // TODO: Send welcome email to admin with company code
        // You can integrate SendGrid, AWS SES, or similar here

    } catch (error) {
        console.error('Error handling successful payment:', error);
        // Log to error monitoring service (e.g., Sentry)
    }
}

/**
 * Generate unique 8-character company code (format: ABCD-1234)
 */
function generateCompanyCode() {
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // Exclude I, O to avoid confusion
    const numbers = '0123456789';
    
    let code = '';
    // 4 letters
    for (let i = 0; i < 4; i++) {
        code += letters.charAt(Math.floor(Math.random() * letters.length));
    }
    code += '-';
    // 4 numbers
    for (let i = 0; i < 4; i++) {
        code += numbers.charAt(Math.floor(Math.random() * numbers.length));
    }
    
    return code;
}

// Start server
app.listen(PORT, () => {
    console.log(`🚀 PPE Vault Payment Server running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`Stripe: ${process.env.STRIPE_SECRET_KEY ? '✅ Configured' : '❌ Missing'}`);
    console.log(`Firebase: ${process.env.FIREBASE_PROJECT_ID ? '✅ Configured' : '❌ Missing'}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    server.close(() => {
        console.log('HTTP server closed');
    });
});
