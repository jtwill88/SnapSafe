# PPE Vault - Secure Payment Server Setup

## 🔒 Security Features Implemented

Your backend server includes enterprise-grade security:

- **Helmet.js** - Sets security HTTP headers
- **CORS** - Restricts cross-origin requests
- **Rate Limiting** - Prevents API abuse (100 requests per 15 min)
- **Input Validation** - Validates all user inputs
- **Environment Variables** - No hardcoded secrets
- **Webhook Verification** - Validates Stripe signatures
- **Error Handling** - Prevents information leakage

## 📦 Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create your `.env` file:**
   ```bash
   cp .env.example .env
   ```

3. **Configure environment variables in `.env`:**

   ### Get Stripe Keys
   - Go to https://dashboard.stripe.com/test/apikeys
   - Copy your **Secret Key** (sk_test_...)
   - Add to `.env`:
     ```
     STRIPE_SECRET_KEY=sk_test_YOUR_SECRET_KEY_HERE
     ```

   ### Get Stripe Webhook Secret
   - Go to https://dashboard.stripe.com/test/webhooks
   - Click "Add endpoint"
   - URL: `http://localhost:3000/webhook` (for testing)
   - Events to send: Select `checkout.session.completed` and `payment_intent.payment_failed`
   - Click "Add endpoint"
   - Copy the **Signing secret** (whsec_...)
   - Add to `.env`:
     ```
     STRIPE_WEBHOOK_SECRET=whsec_YOUR_WEBHOOK_SECRET_HERE
     ```

   ### Get Firebase Admin Credentials
   - Go to Firebase Console > Project Settings > Service Accounts
   - Click "Generate New Private Key"
   - Download the JSON file
   - Add to `.env`:
     ```
     FIREBASE_PROJECT_ID=your-project-id
     FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project-id.iam.gserviceaccount.com
     FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
     ```
   
   > **Note:** Make sure to keep the quotes around the private key and preserve the `\n` characters!

## 🚀 Running the Server

### Development Mode (with auto-restart)
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

Server will start on http://localhost:3000

## 🧪 Testing the Payment Flow

1. **Start the payment server:**
   ```bash
   npm run dev
   ```

2. **In another terminal, start the frontend:**
   ```bash
   cd /workspaces/SnapSafe && python3 -m http.server 8000
   ```

3. **Open your browser:**
   - Go to http://localhost:8000/home.html
   - Click "Get Started" on a plan
   - Fill out the payment form
   - Use Stripe test card: `4242 4242 4242 4242`
   - Any future expiration date and CVC

4. **What happens:**
   - ✅ Payment form submits to `/api/create-checkout-session`
   - ✅ Server creates Stripe checkout session
   - ✅ User redirects to Stripe payment page
   - ✅ After payment, Stripe sends webhook to `/webhook`
   - ✅ Server stores company in Firebase with unique code
   - ✅ User redirects to success page with company code

## 🔐 Security Checklist

Before going to production:

- [ ] Replace all test keys with live keys (`sk_live_...`, `pk_live_...`)
- [ ] Update `FRONTEND_URL` in `.env` to your production domain
- [ ] Update webhook endpoint in Stripe to production URL
- [ ] Update `API_URL` in [payment.html](payment.html#L287) and [payment-success.html](payment-success.html#L236)
- [ ] Set `NODE_ENV=production` in `.env`
- [ ] Use HTTPS (not HTTP) for all production traffic
- [ ] Set up proper firewall rules
- [ ] Enable Stripe webhook signature verification
- [ ] Add error monitoring (e.g., Sentry)
- [ ] Set up SSL certificate
- [ ] Configure database backups
- [ ] Add logging service
- [ ] Test with live Stripe payments
- [ ] Review CORS settings (restrict to your domain only)

## 📁 Files Created

1. **[server.js](server.js)** - Main backend server with:
   - Stripe checkout session creation
   - Webhook handling for payment events
   - Firebase company record creation
   - Security middleware

2. **[.env.example](.env.example)** - Template for environment variables

3. **[package.json](package.json)** - Updated with backend dependencies

4. **[payment.html](payment.html)** - Updated to call real backend API

5. **[payment-success.html](payment-success.html)** - Updated to fetch session details from backend

## 🔥 Firebase Structure

The server automatically creates companies in Firestore:

**Collection:** `companies`
**Document ID:** Company code (e.g., `ABCD-1234`)

**Fields:**
```javascript
{
  companyCode: "ABCD-1234",
  companyName: "Acme Corp",
  contactName: "John Doe",
  adminEmail: "john@acme.com",
  phone: "555-0123",
  employeeCount: 50,
  plan: "1-year",
  storageDuration: "1 year",
  stripeCustomerId: "cus_...",
  stripeSubscriptionId: "sub_...",
  status: "active",
  createdAt: timestamp,
  updatedAt: timestamp
}
```

## 🐛 Troubleshooting

**Server won't start:**
- Check that all environment variables are set in `.env`
- Make sure Firebase credentials are valid
- Verify Stripe keys are correct format

**Payment fails:**
- Check browser console for errors
- Verify server is running on port 3000
- Ensure `API_URL` in payment.html matches server URL
- Check server logs for errors

**Webhook not working:**
- Use Stripe CLI for local testing: `stripe listen --forward-to localhost:3000/webhook`
- Check webhook secret is correct in `.env`
- Verify endpoint URL in Stripe dashboard

## 📞 Support

Need help? Check:
- [Stripe API Docs](https://stripe.com/docs/api)
- [Firebase Admin SDK](https://firebase.google.com/docs/admin/setup)
- [Express.js Guide](https://expressjs.com/en/guide/routing.html)

## ⚠️ IMPORTANT: Never Commit `.env`

The `.env` file contains sensitive secrets and is already in `.gitignore`.
NEVER commit it to version control!
