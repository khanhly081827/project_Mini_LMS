const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const errorHandler = require('./middlewares/errorHandler');
const authRoutes = require('./modules/auth/auth.routes');
const coursesRoutes = require('./modules/courses/courses.routes');
const lessonsRoutes = require('./modules/lessons/lessons.routes');
const assignmentsRoutes = require('./modules/assignments/assignments.routes');

const app = express();

// 1. Cấu hình CORS (hỗ trợ cả localhost:3000 và cấu hình từ CLIENT_URL)
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true
  })
);

// 2. Parse JSON & URL-encoded request body
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// 3. Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Mini LMS API Server đang hoạt động bình thường',
    timestamp: new Date().toISOString()
  });
});

// 4. Khai báo các API routes chính
app.use('/api/auth', authRoutes);
app.use('/api/courses', coursesRoutes);
app.use('/api/lessons', lessonsRoutes);
app.use('/api/assignments', assignmentsRoutes);

// 5. Bắt các route không tồn tại (404)
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Không tìm thấy tài nguyên: ${req.method} ${req.originalUrl}`
  });
});

// 6. Middleware xử lý lỗi tập trung chuẩn JSON
app.use(errorHandler);

module.exports = app;
