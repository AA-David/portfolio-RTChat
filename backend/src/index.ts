import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';

import { connectDB } from './config/db.js';
import { errorHandler, notFound } from './middleware/error.middleware.js';

import usersRouter from './routes/users.route.js';
import conversationsRouter from './routes/conversations.route.js';
import messagesRouter from './routes/messages.route.js';
import filesRouter from './routes/files.route.js';
import snippetsRouter from './routes/snippets.route.js';
import tagsRouter from './routes/tags.route.js';
import authRouter from './routes/auth.route.js';
import { authenticateToken } from './middleware/auth.middleware.js';

const app = express();
const PORT = process.env.PORT || 8000;

app.use(express.json());
app.use(express.urlencoded());
app.use(cookieParser());

app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));

app.use('/auth', authRouter);

app.use('/api/users', authenticateToken, usersRouter);
app.use('/api/conversations', authenticateToken, conversationsRouter);
app.use('/api/messages', authenticateToken, messagesRouter);
app.use('/api/files', authenticateToken, filesRouter);
app.use('/api/snippets', authenticateToken, snippetsRouter);
app.use('/api/tags', authenticateToken, tagsRouter);

app.use(notFound);
app.use(errorHandler);

const start = async () => {
    await connectDB();
    app.listen(PORT, () => {
        console.log('Server started', PORT);
    });
};

start();
