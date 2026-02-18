'use client';

import { useEffect } from 'react';
import { joinAdminRoom, onNewOrder } from '@/lib/socket';

export default function AdminSocketListener() {
    useEffect(() => {
        // Join the admin room to receive broadcasts
        joinAdminRoom();
        console.log('Admin Socket Listener: Joined admin room');

        // Global listener for new orders (optional: could play sound or show notification here)
        const unsub = onNewOrder((order) => {
            console.log('New Order Received:', order.id);
            // We could dispatch a custom event or context update here if needed
        });

        return () => {
            unsub();
        };
    }, []);

    return null; // This component renders nothing
}
