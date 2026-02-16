import { createServer } from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

// Load environment variables
dotenv.config({ path: '.env.local' });

const port = parseInt(process.env.SOCKET_PORT || '5000', 10);
const MONGODB_URI = process.env.MONGODB_URI || '';

if (!MONGODB_URI) {
    console.warn('Warning: MONGODB_URI not found in environment variables');
}

// Connect to MongoDB
mongoose.connect(MONGODB_URI)
    .then(() => console.log('MongoDB connected successfully'))
    .catch((err) => console.error('MongoDB connection error:', err));

const httpServer = createServer();
const io = new Server(httpServer, {
    cors: {
        origin: [
            process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3002',
            'http://localhost:3000',
            'http://localhost:3001',
            'http://localhost:3002',
            '*' // Temporarily allow all for debugging if needed, but specific is better
        ],
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        credentials: true
    },
});

// Socket.IO event handlers
io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    // Join order room for tracking
    socket.on('join-order-room', (orderId: string) => {
        socket.join(`order:${orderId}`);
        console.log(`Socket ${socket.id} joined order room: ${orderId}`);
    });

    // Leave order room
    socket.on('leave-order-room', (orderId: string) => {
        socket.leave(`order:${orderId}`);
        console.log(`Socket ${socket.id} left order room: ${orderId}`);
    });

    // Join admin room
    socket.on('join-admin-room', () => {
        socket.join('admin');
        console.log(`Socket ${socket.id} joined admin room`);
    });

    // Update order status (from admin)
    socket.on('update-order-status', (data: { orderId: string; status: string }) => {
        // Broadcast to the specific order room
        io.to(`order:${data.orderId}`).emit('order-status-update', {
            orderId: data.orderId,
            status: data.status,
        });

        // Also broadcast to admin room
        io.to('admin').emit('order-status-update', {
            orderId: data.orderId,
            status: data.status,
        });

        console.log(`Order ${data.orderId} status updated to ${data.status}`);
    });

    // Handle new orders
    socket.on('new-order', (order: any) => {
        io.to('admin').emit('new-order', order);
        console.log(`New order broadcast: ${order.id}`);
    });

    // NEW: Handle menu updates
    socket.on('menu-update', () => {
        // Broadcast to everyone that menu has changed
        io.emit('menu-updated');
        console.log('Menu update broadcasted to all clients');
    });

    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
    });
});

// Initialize Scheduler
// Dynamic import to avoid issues with models loading before DB connection if not handled right
import('./src/lib/scheduler').then(({ initScheduler }) => {
    initScheduler(io);
    console.log('Scheduler initialized');
}).catch(err => {
    console.error('Failed to initialize scheduler:', err);
});

httpServer.listen(port, () => {
    console.log(`> Socket.IO server ready on http://localhost:${port}`);
});
