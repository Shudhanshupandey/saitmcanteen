
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { createOrder, getUserByMobile } from '../src/lib/db';
import { connectToDatabase } from '../src/lib/mongodb';
import { MenuItem } from '../src/types';
import MenuItemModel from '../src/models/MenuItem';

dotenv.config({ path: '.env.local' });

async function debugOrder() {
    try {
        await connectToDatabase();
        console.log('✅ DB Connected');

        // 1. Get User
        const mobile = '9876543210';
        const user = await getUserByMobile(mobile);
        if (!user) {
            console.error('❌ User not found:', mobile);
            return;
        }
        console.log('✅ User found:', user.name);

        // 2. Get Menu Item
        const item = await MenuItemModel.findOne();
        if (!item) {
            console.error('❌ No menu items found');
            return;
        }
        console.log('✅ Menu item found:', item.name, item._id);

        // 3. Create Order
        const studentDetails = {
            name: user.name,
            mobile: user.mobile,
            rollNumber: user.rollNumber
        };

        const items = [{
            menuItemId: item._id.toString(),
            name: item.name,
            quantity: 1,
            price: item.price,
            prepTime: item.prepTime || 10
        }];

        const totalAmount = item.price;
        const estimatedReadyTime = new Date(Date.now() + 10 * 60000).toISOString();

        console.log('Attempting createOrder...');
        const order = await createOrder(
            user.id,
            studentDetails,
            items as any,
            totalAmount,
            estimatedReadyTime,
            'UPI',
            0,
            0
        );

        if (order) {
            console.log('✅ Order created:', order.id);
        } else {
            console.error('❌ createOrder returned null');
        }

    } catch (error: any) {
        console.error('❌ Script Error:', error.message);
        console.error(error);
    } finally {
        await mongoose.disconnect();
    }
}

debugOrder();
