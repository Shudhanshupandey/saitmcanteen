'use client';

import { io, Socket } from 'socket.io-client';
import { ClientToServerEvents, ServerToClientEvents } from '@/types';

let socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;

export function getSocket(): Socket<ServerToClientEvents, ClientToServerEvents> {
    if (!socket) {
        const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001';
        socket = io(socketUrl, {
            transports: ['websocket', 'polling'],
            autoConnect: false,
            reconnectionAttempts: 3,
            reconnectionDelay: 2000,
            timeout: 5000,
        });

        socket.on('connect', () => {
            console.log('Socket connected:', socket?.id);
        });

        socket.on('disconnect', () => {
            console.log('Socket disconnected');
        });

        socket.on('connect_error', (error) => {
            console.warn('Socket server not available:', error.message);
        });

        socket.connect();
    }

    return socket;
}

export function disconnectSocket() {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
}

// Order tracking functions
export function joinOrderRoom(orderId: string) {
    const s = getSocket();
    s.emit('join-order-room', orderId);
}

export function leaveOrderRoom(orderId: string) {
    const s = getSocket();
    s.emit('leave-order-room', orderId);
}

// Admin functions
export function joinAdminRoom() {
    const s = getSocket();
    s.emit('join-admin-room');
}

export function updateOrderStatusEmit(orderId: string, status: string) {
    const s = getSocket();
    s.emit('update-order-status', { orderId, status: status as any });
}

export function emitNewOrder(order: any) {
    const s = getSocket();
    s.emit('new-order', order);
}

export function emitMenuUpdate() {
    const s = getSocket();
    s.emit('menu-update');
}

// Event listeners
import { OrderStatus } from '@/types';

// ... (keep existing code)

export function onOrderStatusUpdate(callback: (data: { orderId: string; status: OrderStatus }) => void) {
    const s = getSocket();
    s.on('order-status-update', callback);
    return () => s.off('order-status-update', callback);
}

export function onNewOrder(callback: (order: any) => void) {
    const s = getSocket();
    s.on('new-order', callback);
    return () => s.off('new-order', callback);
}

export function onOrderReadySoon(callback: (data: { orderId: string; minutesLeft: number }) => void) {
    const s = getSocket();
    s.on('order-ready-soon', callback);
    return () => s.off('order-ready-soon', callback);
}

export function onMenuUpdate(callback: () => void) {
    const s = getSocket();
    s.on('menu-updated', callback);
    return () => s.off('menu-updated', callback);
}
