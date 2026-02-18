
'use client';

import { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { onNewOrder, onOrderStatusUpdate } from '@/lib/socket';
import { Bell, CheckCircle, Clock, XCircle, ShoppingBag } from 'lucide-react';

type Activity = {
    id: string;
    type: 'ORDER_NEW' | 'ORDER_STATUS' | 'ORDER_CANCELLED';
    message: string;
    timestamp: Date;
    details?: any;
};

export function ActivityFeed() {
    const [activities, setActivities] = useState<Activity[]>([]);

    useEffect(() => {
        // Mock socket connection or actual listeners
        const unsubNew = onNewOrder((order: any) => {
            addActivity({
                id: Date.now().toString(),
                type: 'ORDER_NEW',
                message: `New Order #${order.id.slice(-6)} placed by ${order.studentDetails.name}`,
                timestamp: new Date(),
                details: order
            });
        });

        const unsubUpdate = onOrderStatusUpdate(({ orderId, status }: { orderId: string, status: string }) => {
            let message = `Order #${orderId.slice(-6)} updated to ${status}`;
            let type: Activity['type'] = 'ORDER_STATUS';

            if (status === 'CANCELLED') type = 'ORDER_CANCELLED';

            addActivity({
                id: Date.now().toString(),
                type,
                message,
                timestamp: new Date()
            });
        });

        return () => {
            unsubNew();
            unsubUpdate();
        };
    }, []);

    const addActivity = (activity: Activity) => {
        setActivities(prev => [activity, ...prev].slice(0, 50)); // Keep last 50
    };

    return (
        <Card className="h-full max-h-[500px] flex flex-col">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Bell className="w-5 h-5" />
                    Live Activity
                </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto pr-2">
                {activities.length === 0 ? (
                    <p className="text-gray-400 text-sm text-center py-4">No recent activity</p>
                ) : (
                    <div className="space-y-4">
                        {activities.map(activity => (
                            <div key={activity.id} className="flex gap-3 text-sm animate-in fade-in slide-in-from-right-4 duration-300">
                                <div className="mt-1">
                                    {activity.type === 'ORDER_NEW' && <ShoppingBag className="w-4 h-4 text-blue-500" />}
                                    {activity.type === 'ORDER_STATUS' && <Clock className="w-4 h-4 text-orange-500" />}
                                    {activity.type === 'ORDER_CANCELLED' && <XCircle className="w-4 h-4 text-red-500" />}
                                </div>
                                <div>
                                    <p className="text-gray-800 dark:text-gray-200">{activity.message}</p>
                                    <p className="text-xs text-gray-500">
                                        {activity.timestamp.toLocaleTimeString()}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
