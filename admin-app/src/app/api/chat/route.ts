import { NextRequest, NextResponse } from 'next/server';
import { processChat, getGreeting } from '@/lib/ai-service';
import { ChatContext, ChatMessage, MenuItem } from '@/types';
import { getUserByMobile, createOrder, getAvailableMenu } from '@/lib/db';
import { verifyStudentToken } from '@/lib/auth';
import { verifyToken } from '@/lib/auth-helpers';
import { isItemAvailableForTime, calculateEstimatedReadyTime } from '@/lib/time-manager';

// Sample menu for AI context when Google Sheets is not configured
const SAMPLE_MENU: MenuItem[] = [
    { id: 'ITEM001', name: 'Samosa', description: 'Crispy fried pastry', price: 15, prepTime: 5, category: 'Snacks', available: true },
    { id: 'ITEM002', name: 'Veg Sandwich', description: 'Fresh vegetables', price: 35, prepTime: 8, category: 'Snacks', available: true },
    { id: 'ITEM003', name: 'Masala Dosa', description: 'Crispy dosa', price: 50, prepTime: 12, category: 'South Indian', available: true },
    { id: 'ITEM004', name: 'Idli (2 pcs)', description: 'Steamed rice cakes', price: 30, prepTime: 5, category: 'South Indian', available: true },
    { id: 'ITEM005', name: 'Chole Bhature', description: 'Chickpea curry', price: 60, prepTime: 10, category: 'North Indian', available: true },
    { id: 'ITEM006', name: 'Veg Thali', description: 'Complete meal', price: 80, prepTime: 15, category: 'Meals', available: true },
    { id: 'ITEM007', name: 'Paneer Butter Masala', description: 'Cottage cheese curry', price: 90, prepTime: 15, category: 'North Indian', available: true },
    { id: 'ITEM008', name: 'Veg Biryani', description: 'Fragrant rice', price: 70, prepTime: 12, category: 'Rice', available: true },
    { id: 'ITEM009', name: 'Maggi', description: 'Instant noodles', price: 30, prepTime: 8, category: 'Snacks', available: true },
    { id: 'ITEM010', name: 'Chai', description: 'Indian spiced tea', price: 10, prepTime: 3, category: 'Beverages', available: true },
    { id: 'ITEM011', name: 'Coffee', description: 'Hot coffee', price: 15, prepTime: 3, category: 'Beverages', available: true },
    { id: 'ITEM012', name: 'Cold Coffee', description: 'Chilled coffee', price: 40, prepTime: 5, category: 'Beverages', available: true },
    { id: 'ITEM013', name: 'Mango Lassi', description: 'Mango yogurt drink', price: 35, prepTime: 5, category: 'Beverages', available: true },
    { id: 'ITEM014', name: 'Pav Bhaji', description: 'Spiced vegetable mash', price: 50, prepTime: 10, category: 'Street Food', available: true },
    { id: 'ITEM015', name: 'Aloo Paratha', description: 'Stuffed potato bread', price: 40, prepTime: 10, category: 'North Indian', available: true },
];

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { message, context } = body as {
            message: string;
            context?: Partial<ChatContext>;
        };

        if (!message) {
            return NextResponse.json(
                { success: false, error: 'Message is required' },
                { status: 400 }
            );
        }

        // Fetch menu from MongoDB (fall back to SAMPLE_MENU if DB fails)
        let menuItems: MenuItem[] = SAMPLE_MENU;
        try {
            const dbMenu = await getAvailableMenu();
            if (dbMenu && dbMenu.length > 0) {
                menuItems = dbMenu;
            }
        } catch (error) {
            console.error('Failed to fetch menu from DB, using sample:', error);
        }

        // Build chat context
        const chatContext: ChatContext = {
            userId: '', // Placeholder, will be populated below
            messages: context?.messages || [],
            currentOrder: context?.currentOrder || [],
            studentDetails: context?.studentDetails || {},
            orderStep: context?.orderStep || 'browsing',
            menu: menuItems,
            paymentMethod: context?.paymentMethod,
            walletBalance: context?.walletBalance,
        };

        // Authenticate user
        const token = request.cookies.get('auth_token')?.value;
        if (token) {
            const payload = await verifyToken(token);
            if (payload) {
                chatContext.userId = payload.userId;
                console.log('[ChatAPI] Authenticated User ID:', chatContext.userId);

                // Fetch full user details from DB to ensure we have name and rollNumber
                // The token might be old or incomplete, so DB is source of truth
                const mobile = payload.mobile || payload.phone;
                if (mobile) {
                    const user = await getUserByMobile(mobile);
                    if (user) {
                        chatContext.studentDetails = {
                            ...chatContext.studentDetails,
                            name: user.name,
                            mobile: user.mobile,
                            rollNumber: user.rollNumber
                        };
                        chatContext.walletBalance = user.walletBalance;
                    }
                }
            }
        }

        // If not authenticated, we might want to prompt login or handle guest logic
        // For now, let's proceed but order creation will fail if userId is missing

        // Fetch wallet balance: try cookie-based auth first, then fall back to phone in context
        let walletPhone = chatContext.studentDetails.mobile;
        if (!walletPhone) {
            const student = await verifyStudentToken(request);
            if (student) {
                walletPhone = student.phone;
            }
        }
        if (walletPhone) {
            const user = await getUserByMobile(walletPhone);
            if (user) {
                chatContext.walletBalance = user.walletBalance;
            }
        }

        // If no Groq API key, provide a fallback response
        if (!process.env.GROQ_API_KEY) {
            return NextResponse.json({
                success: true,
                data: {
                    message: getFallbackResponse(message, chatContext),
                    orderUpdate: null,
                    context: chatContext,
                },
            });
        }

        // Process with AI
        const response = await processChat(message, chatContext);

        // Check if order is confirmed and completed
        if (response.orderUpdate?.orderConfirmed && response.orderUpdate.step === 'completed') {
            // Persist order to database
            const finalOrderItems = response.orderUpdate.items || chatContext.currentOrder;

            // Validate time availability for all items
            const unavailableItems = finalOrderItems.filter(item => {
                const menuItem = chatContext.menu.find(m => m.id === item.menuItemId || m.name === item.name);
                if (!menuItem) return false;
                // Cast to any to access availableFrom/Till which might not be in MenuItem type depending on resolution
                return !isItemAvailableForTime(menuItem as any);
            });

            if (unavailableItems.length > 0) {
                return NextResponse.json({
                    success: true,
                    data: {
                        message: `Sorry, the following items are not available at this time: ${unavailableItems.map(i => i.name).join(', ')}. Please remove them to proceed.`,
                        orderUpdate: null,
                        context: chatContext
                    }
                });
            }

            const finalStudentDetails = { ...chatContext.studentDetails, ...response.orderUpdate.studentDetails } as any;
            const finalTotal = finalOrderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

            // Calculate estimated ready time
            const itemsForCalc = finalOrderItems.map(item => ({
                prepTime: item.prepTime,
                quantity: item.quantity
            }));
            const estimatedReadyAt = calculateEstimatedReadyTime(itemsForCalc);

            // Determine payment amounts
            let walletAmountUsed = 0;
            let upiAmountUsed = 0;
            let paymentMethod = response.orderUpdate.paymentMethod || chatContext.paymentMethod || 'UPI';

            // Re-fetch wallet balance from DB to ensure accuracy
            let walletBalance = 0;
            if (chatContext.studentDetails.mobile) {
                const user = await getUserByMobile(chatContext.studentDetails.mobile);
                if (user) {
                    walletBalance = user.walletBalance;
                    console.log(`[ChatAPI] Refreshed wallet balance for ${chatContext.studentDetails.mobile}: ${walletBalance}`);
                }
            } else {
                walletBalance = chatContext.walletBalance || 0;
            }

            // Atomic wallet deduction logic for Chat
            let walletDeducted = false;
            if (paymentMethod === 'WALLET' || paymentMethod === 'MIXED') {
                const mobile = chatContext.studentDetails.mobile || '';
                const user = await getUserByMobile(mobile);
                if (!user) {
                    return NextResponse.json({
                        success: true,
                        data: {
                            message: "Error: User not found for wallet payment.",
                            orderUpdate: null,
                            context: chatContext
                        }
                    });
                }

                if (user.walletBalance < walletAmountUsed) {
                    return NextResponse.json({
                        success: true,
                        data: {
                            message: `⚠️ **Insufficient Wallet Balance**\n\nYou have ₹${user.walletBalance}, but the order requires ₹${walletAmountUsed}.\nPlease add money to your wallet or choose UPI.`,
                            orderUpdate: null,
                            context: chatContext
                        }
                    });
                }

                const tempOrderId = `PENDING-CHAT-${Date.now()}`;
                const deductResult = await import('@/lib/db').then(mod => mod.deductFromWallet(mobile, walletAmountUsed, tempOrderId));

                if (!deductResult) {
                    return NextResponse.json({
                        success: true,
                        data: {
                            message: "❌ **Wallet Transaction Failed**\nCould not deduct money. Please try again.",
                            orderUpdate: null,
                            context: chatContext
                        }
                    });
                }
                walletDeducted = true;
                walletBalance = deductResult.newBalance; // Update local var for response
            } else {
                upiAmountUsed = finalTotal;
            }

            // Create order 
            console.log('[ChatAPI] Creating order for User ID:', chatContext.userId);
            const newOrder = await createOrder(
                chatContext.userId || '', // Ensure userId is present in context
                finalStudentDetails,
                finalOrderItems,
                finalTotal,
                estimatedReadyAt.toISOString(),
                paymentMethod,
                walletAmountUsed,
                upiAmountUsed
            );

            if (newOrder) {
                // enhancing the AI message with the actual Order ID
                response.message += `\n\n✅ **Order Placed Successfully!**\nOrder ID: **${newOrder.id}**\n\nYou can track your order status using this ID.`;

                // Clear the current order context for next time
                chatContext.currentOrder = [];
                chatContext.orderStep = 'browsing';

                // Return explicit success flags
                return NextResponse.json({
                    success: true,
                    data: {
                        ...response,
                        context: chatContext,
                        orderCompleted: true,
                        orderId: newOrder.id,
                        newWalletBalance: walletBalance // Return updated balance
                    },
                });
            } else {
                response.message += `\n\n❌ **Order Creation Failed**\nSomething went wrong while placing your order. Please try again or contact support.`;
            }
        }

        return NextResponse.json({
            success: true,
            data: {
                ...response,
                context: chatContext,
                orderCompleted: false
            },
        });
    } catch (error) {
        console.error('Error processing chat:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to process message' },
            { status: 500 }
        );
    }
}

// Fallback response generator when AI is not available
function getFallbackResponse(message: string, context: ChatContext): string {
    const lowerMessage = message.toLowerCase();

    // Greeting
    if (lowerMessage.includes('hi') || lowerMessage.includes('hello') || lowerMessage.includes('hey')) {
        return getGreeting();
    }

    // Menu request
    if (lowerMessage.includes('menu') || lowerMessage.includes('food') || lowerMessage.includes('what') && lowerMessage.includes('have')) {
        const menuList = context.menu
            .filter(item => item.available)
            .map(item => `• **${item.name}** - ₹${item.price} _(${item.prepTime} min)_`)
            .join('\n');

        return `Here's our available menu:\n\n${menuList}\n\nWhat would you like to order? Just tell me the item names and quantities!`;
    }

    // Order related
    if (lowerMessage.includes('order')) {
        return "I'd be happy to help you place an order! Please tell me what items you'd like and the quantities. For example: 'I want 2 samosas and 1 chai'";
    }

    // Default
    return `I'm SAITM Canteen's ordering assistant. I can help you:

• **View our menu** - Just say "show menu"
• **Place an order** - Tell me what you'd like
• **Track your order** - Share your order ID

How can I help you today?`;
}
