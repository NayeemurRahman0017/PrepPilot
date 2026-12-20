import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { toNodeHandler } from 'better-auth/node';
import connectDB from './config/database.js';
import { initializeAuth, getAuth } from './config/auth.js';
import { errorHandler } from './middleware/errorHandler.js';
import config from './config/constants.js';

import authRoutes from './routes/authRoutes.js';
import resumeRoutes from './routes/resumeRoutes.js';
import sessionRoutes from './routes/sessionRoutes.js';
import questionRoutes from './routes/questionRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import roadmapRoutes from './routes/roadmapRoutes.js';
import aptitudeRoutes from './routes/aptitudeRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import jobRoutes from './routes/jobRoutes.js';
import superAdminRoutes from './routes/superAdminRoutes.js';
import subscriptionRoutes from './routes/subscriptionRoutes.js';
import supportRoutes from './routes/supportRoutes.js';
import careerChatRoutes from './routes/careerChatRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import interviewRoutes from './routes/interviewRoutes.js';

dotenv.config();

const missingStripeSettings = [
  'STRIPE_SECRET_KEY',
  'STRIPE_WEBHOOK_SECRET',
  'STRIPE_MONTHLY_PRICE_ID',
  'STRIPE_YEARLY_PRICE_ID',
].filter((name) => !process.env[name]?.trim());

if (missingStripeSettings.length > 0) {
  console.warn(
    `Stripe billing is not fully configured. Missing: ${missingStripeSettings.join(', ')}`
  );
}

await connectDB();
initializeAuth(mongoose.connection.db);

const app = express();
const PORT = config.PORT || 5000;

// Render/Vercel sit behind a proxy; without this req.ip is the proxy address.
app.set('trust proxy', 1);

app.use('/api/subscription/webhook', express.raw({ type: 'application/json' }));

// Origins come from FRONTEND_URL only (comma-separated, e.g.
// https://your-app.vercel.app,https://your-app-git-branch.vercel.app).
const allowedOrigins = [
  ...(config.FRONTEND_URL || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean),
  'http://127.0.0.1:5173',
];

if (
  process.env.NODE_ENV === 'production'
  && !allowedOrigins.some((origin) => !/^https?:\/\/(localhost|127\.0\.0\.1)/.test(origin))
) {
  console.warn(
    'FRONTEND_URL has no deployed frontend origin. CORS will reject the Vercel site '
    + 'until FRONTEND_URL is set (e.g. https://your-app.vercel.app).'
  );
}

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
})
);
app.use(cookieParser());
app.use('/api/auth', authRoutes);
app.all('/api/auth/*splat', toNodeHandler(getAuth()));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to PrepPilot API!",
    status: "Server is running"
  });
});


app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
  });
});


app.use('/api/resumes', resumeRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/roadmaps', roadmapRoutes);
app.use('/api/aptitude', aptitudeRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/superadmin', superAdminRoutes);
app.use('/api/subscription', subscriptionRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/career-chat', careerChatRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/interviews', interviewRoutes);


app.use(errorHandler);


app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.url} not found`,
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n Server listening on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
  console.log(`Frontend URL: ${config.FRONTEND_URL}`);
});