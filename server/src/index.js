import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import orderRoutes from './routes/orders.js';
import kpiRoutes from './routes/kpi.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Indispensable derrière le proxy de Render pour express-rate-limit
app.set('trust proxy', 1);

app.use(helmet());

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''));

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origine non autorisée par CORS'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timezone: 'Africa/Algiers' });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/kpi', kpiRoutes);

// Gestion globale des erreurs (y compris Multer / CORS)
app.use((err, _req, res, _next) => {
  console.error(err.message);
  res.status(err.status || 400).json({ message: err.message || 'Erreur serveur' });
});

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Serveur Atelier démarré sur le port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Impossible de démarrer le serveur:', err.message);
    process.exit(1);
  });
