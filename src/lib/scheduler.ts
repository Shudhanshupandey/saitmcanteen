import cron from 'node-cron';
import { Server as SocketIOServer } from 'socket.io';
import Order from '@/models/Order';

let io: SocketIOServer | null = null;

export const initScheduler = (socketIO: SocketIOServer) => {
    io = socketIO;

    // Run every minute
    cron.schedule('* * * * *', async () => {
        try {
            await checkUpcomingOrders();
        } catch (error) {
            console.error('Error in scheduler:', error);
        }
    });

    console.log('Scheduler initialized: Checking for upcoming orders every minute.');
};

async function checkUpcomingOrders() {
    if (!io) return;

    const now = new Date();
    // Check for orders due in 5-6 minutes
    const fiveMinutesFromNow = new Date(now.getTime() + 5 * 60000);
    const sixMinutesFromNow = new Date(now.getTime() + 6 * 60000);

    // Find orders that are PREPARING and estimated to be ready in approx 5 minutes
    const orders = await Order.find({
        status: 'PREPARING',
        estimatedReadyAt: {
            $gte: fiveMinutesFromNow,
            $lt: sixMinutesFromNow
        }
    });

    for (const order of orders) {
        // Emit event to specific order room
        io.to(`order:${order.orderId}`).emit('order-ready-soon', {
            orderId: order.orderId,
            minutesLeft: 5,
            message: 'Your food will be ready in 5 minutes!'
        });

        // Also notify admin
        io.to('admin').emit('order-alert', {
            orderId: order.orderId,
            message: `Order #${order.orderId} due in 5 min`
        });

        console.log(`Sent 5-min warning for Order ${order.orderId}`);
    }
}
