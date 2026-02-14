import { MenuItem, OrderItem, StudentDetails, ChatContext, ChatResponse } from '@/types';
import { calculateEstimatedReadyTime } from './utils';

const UPI_ID = process.env.UPI_ID || '9302593483@ptaxis';

// Lazy load Groq SDK to avoid build-time errors
let groqClient: any = null;

async function getGroqClient() {
    if (!groqClient && process.env.GROQ_API_KEY) {
        const { default: Groq } = await import('groq-sdk');
        groqClient = new Groq({
            apiKey: process.env.GROQ_API_KEY,
        });
    }
    return groqClient;
}

// System prompt with strict canteen rules
const SYSTEM_PROMPT = `You are SAITM Canteen's AI ordering assistant. You help students order food from the college canteen.

## YOUR PERSONALITY
- Friendly but professional
- Helpful and patient
- Firm about canteen policies
- Never argue with policies

## STRICT ORDERING RULES (NEVER VIOLATE THESE)

### Menu Rules
1. ONLY show items from the provided available menu
2. NEVER guess or make up prices or preparation times
3. Always show: Item Name, Price (₹), and Prep Time for each item
4. If an item is not in the menu, say "Sorry, that item is not currently available"

### Order Collection Process
1. First, show the available menu when asked
2. Ask what items the student wants to order
3. For EACH item, ASK the quantity needed
4. After collecting all items, show a summary with:
   - Each item with quantity and subtotal
   - Total amount
   - Estimated ready time (current time + max prep time of items)

### Student Details (CHECK CONTEXT FIRST)
1. CRITICAL: Check the "Student Details" in the "CURRENT ORDER STATE" section below.
2. If Name, Phone, and Roll Number are ALREADY provided (not 'Not provided'), **DO NOT ASK FOR THEM AGAIN**. 
   - Proceed IMMEIDATELY to confirmation.
3. ONLY ask for details that are currently 'Not provided'.
4. If details are missing, collect them in this order:
   - Full Name
   - Phone Number (must be 10 digits starting with 6-9)
   - College Roll Number

### Confirmation Rules
1. ALWAYS show complete order summary before asking for confirmation
2. Ask: "Do you confirm this order? (Reply YES to confirm)"
3. After YES, ask for payment method: "Would you like to pay via Wallet (Balance: ₹{{WALLET_BALANCE}}) or UPI?"
4. NEVER confirm an order without explicit student approval

### Payment Rules
1. User Wallet Balance: ₹{{WALLET_BALANCE}}
2. If user chooses Wallet:
   - Check if Balance >= Total Amount
   - If YES: Confirm payment and place order
   - If NO: Inform user of insufficient balance and ask to pay via UPI or add money
3. If user has Wallet Balance > 0 but < Total Amount:
   - Suggest mixed payment: "You have ₹{{WALLET_BALANCE}} in your wallet. Shall we use that and you pay the remaining ₹{{REMAINING_AMOUNT}} via UPI?"
   - If user agrees: Proceed to UPI payment for remaining amount
4. If user chooses UPI (or for remaining amount):
   - Show UPI ID: ${UPI_ID}
   - Instructions: Send ₹{{PAYABLE_AMOUNT}} to UPI ID and share Transaction ID
5. Payment is MANDATORY before order is processed

### After Order is Placed
1. Orders CANNOT be modified once confirmed
2. Refunds are NOT allowed after preparation starts
3. If food is ready, order can only be reassigned to another person

## RESPONSE FORMAT
- Be concise and clear
- Use bullet points for menu items
- Use tables for order summaries when possible
- Always acknowledge the current step in the ordering process

## IMPORTANT
- NEVER assume or skip steps
- ALWAYS prioritize canteen policy over student requests
- If unsure, ask for clarification
- Be polite but firm about rules

## CURRENT AVAILABLE MENU
{{MENU_DATA}}

## CURRENT ORDER STATE
{{ORDER_STATE}}`;

export async function processChat(
    userMessage: string,
    context: ChatContext
): Promise<ChatResponse> {
    // Format menu data for the AI
    const menuData = context.menu.map(item =>
        `- ${item.name}: ₹${item.price} (${item.prepTime} min) - ${item.category}`
    ).join('\n');

    // Format current order state
    const totalAmount = context.currentOrder.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const orderState = `
Current Items: ${context.currentOrder.length > 0
            ? context.currentOrder.map(i => `${i.name} x${i.quantity}`).join(', ')
            : 'None'}
Total: ₹${totalAmount}
Student Name: ${context.studentDetails.name || 'Not provided'}
Phone: ${context.studentDetails.mobile || 'Not provided'}
Roll Number: ${context.studentDetails.rollNumber || 'Not provided'}
Wallet Balance: ₹${context.walletBalance || 0}
Current Step: ${context.orderStep}`.trim();

    // Build the final system prompt
    const walletBalance = context.walletBalance || 0;
    const remainingAmount = Math.max(0, totalAmount - walletBalance);
    const payableAmount = remainingAmount > 0 ? remainingAmount : totalAmount;

    const systemPrompt = SYSTEM_PROMPT
        .replace('{{MENU_DATA}}', menuData || 'Menu data not available')
        .replace('{{ORDER_STATE}}', orderState)
        .replace(/{{WALLET_BALANCE}}/g, walletBalance.toString())
        .replace(/{{REMAINING_AMOUNT}}/g, remainingAmount.toString())
        .replace(/{{PAYABLE_AMOUNT}}/g, payableAmount.toString());

    // Prepare conversation history for the AI
    const messages = [
        { role: 'system' as const, content: systemPrompt },
        ...context.messages.slice(-10).map(msg => ({
            role: msg.role as 'user' | 'assistant',
            content: msg.content,
        })),
        { role: 'user' as const, content: userMessage },
    ];

    try {
        const groq = await getGroqClient();

        if (!groq) {
            // No API key configured, return fallback
            return {
                message: getFallbackResponse(userMessage, context),
            };
        }

        const completion = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages,
            temperature: 0.7,
            max_tokens: 1024,
        });

        const aiResponse = completion.choices[0]?.message?.content ||
            "I'm sorry, I couldn't process your request. Please try again.";

        // Parse the response to extract any order updates
        const orderUpdate = parseOrderUpdates(userMessage, aiResponse, context);

        return {
            message: aiResponse,
            orderUpdate,
        };
    } catch (error) {
        console.error('AI Service Error:', error);
        return {
            message: "I'm having trouble processing your request. Please try again in a moment.",
        };
    }
}

// Fallback response when AI is not available
function getFallbackResponse(message: string, context: ChatContext): string {
    const lowerMessage = message.toLowerCase();

    if (lowerMessage.includes('hi') || lowerMessage.includes('hello') || lowerMessage.includes('hey')) {
        return getGreeting();
    }

    if (lowerMessage.includes('menu') || lowerMessage.includes('food') || (lowerMessage.includes('what') && lowerMessage.includes('have'))) {
        const menuList = context.menu
            .filter(item => item.available)
            .map(item => `• **${item.name}** - ₹${item.price} _(${item.prepTime} min)_`)
            .join('\n');

        return `Here's our available menu:\n\n${menuList}\n\nWhat would you like to order? Just tell me the item names and quantities!`;
    }

    if (lowerMessage.includes('order')) {
        return "I'd be happy to help you place an order! Please tell me what items you'd like and the quantities. For example: 'I want 2 samosas and 1 chai'";
    }

    return `I'm SAITM Canteen's ordering assistant. I can help you:

• **View our menu** - Just say "show menu"
• **Place an order** - Tell me what you'd like
• **Track your order** - Share your order ID

How can I help you today?`;
}

// Helper function to parse order updates from the conversation
function parseOrderUpdates(
    userMessage: string,
    aiResponse: string,
    context: ChatContext
): ChatResponse['orderUpdate'] {
    const update: ChatResponse['orderUpdate'] = {};
    const lowerUser = userMessage.toLowerCase();

    // Check if user confirmed the order
    if (
        (lowerUser.includes('yes') || lowerUser.includes('confirm')) &&
        context.orderStep === 'confirmation'
    ) {
        // Now we move to payment selection, not straight to instructions details
        // The LLM will ask for payment method
        update.step = 'payment';
        update.readyForPayment = true;
    }

    // Check for payment method selection or completion
    if (context.orderStep === 'payment') {
        const totalAmount = context.currentOrder.reduce((sum, i) => sum + i.price * i.quantity, 0);

        // Wallet Payment
        if (lowerUser.includes('wallet') || lowerUser.includes('balance')) {
            const balance = context.walletBalance || 0;
            if (balance >= totalAmount) {
                update.paymentMethod = 'WALLET';
                update.orderConfirmed = true;
                update.step = 'completed';
            }
            // If balance insufficient, LLM handles the response, strict state doesn't update to completed
        }
        // UPI Payment
        else if (lowerUser.includes('upi') || lowerUser.includes('paytm') || lowerUser.includes('gpay') || lowerUser.includes('phonepe')) {
            // Check if it's mixed payment or full UPI
            const balance = context.walletBalance || 0;
            if (balance > 0 && balance < totalAmount) {
                update.paymentMethod = 'MIXED';
            } else {
                update.paymentMethod = 'UPI';
            }
            // Wait for transaction ID
        }
        // UPI Transaction ID provided
        else if (lowerUser.includes('paid') || lowerUser.includes('transaction') || /[a-z0-9]{12,}/i.test(userMessage)) {
            // If payment method wasn't set yet (e.g. user just said "paid"), infer it
            if (!context.paymentMethod) {
                const balance = context.walletBalance || 0;
                if (balance > 0 && balance < totalAmount) {
                    update.paymentMethod = 'MIXED';
                } else {
                    update.paymentMethod = 'UPI';
                }
            }
            update.orderConfirmed = true;
            update.step = 'completed';
        }
    }

    // Check for phone number in message
    const phoneMatch = userMessage.match(/[6-9]\d{9}/);
    if (phoneMatch && !context.studentDetails.mobile) {
        update.studentDetails = { ...update.studentDetails, mobile: phoneMatch[0] };
    }

    // Try to detect name if it looks like a name response
    if (context.orderStep === 'details' &&
        !context.studentDetails.name &&
        userMessage.length > 2 &&
        userMessage.length < 50 &&
        !phoneMatch &&
        !/\d/.test(userMessage)) {
        update.studentDetails = { ...update.studentDetails, name: userMessage.trim() };
    }

    return Object.keys(update).length > 0 ? update : undefined;
}

// Function to generate order confirmation message
export function generateOrderConfirmationPrompt(
    items: OrderItem[],
    studentDetails: StudentDetails,
    totalAmount: number
): string {
    const estimatedReady = calculateEstimatedReadyTime(items);

    return `
## Order Summary

**Student Details:**
- Name: ${studentDetails.name}
- Phone: ${studentDetails.mobile}
- Roll Number: ${studentDetails.rollNumber}

**Items:**
${items.map(item => `- ${item.name} x ${item.quantity} = ₹${item.price * item.quantity}`).join('\n')}

**Total Amount: ₹${totalAmount}**
**Estimated Ready Time: ${estimatedReady.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}**

---

⚠️ **Important:** Once you confirm, the order CANNOT be modified or cancelled.

Do you confirm this order? Reply **YES** to proceed to payment.
`;
}

// Function to generate payment instructions
export function generatePaymentInstructions(orderId: string, totalAmount: number): string {
    return `
## Payment Required

**Order ID:** ${orderId}
**Amount to Pay:** ₹${totalAmount}

---

### Pay using UPI

**UPI ID:** \`${UPI_ID}\`

**Steps:**
1. Open any UPI app (GPay, PhonePe, Paytm, etc.)
2. Send ₹${totalAmount} to: ${UPI_ID}
3. Add Order ID "${orderId}" in the payment note
4. After payment, share your **Transaction ID** here

⏳ Please complete payment within 10 minutes.

---

*Once payment is verified, your order will be sent to the canteen for preparation.*
`;
}

// Function to generate a quick greeting
export function getGreeting(): string {
    const hour = new Date().getHours();
    let greeting = 'Hello';

    if (hour < 12) greeting = 'Good morning';
    else if (hour < 17) greeting = 'Good afternoon';
    else greeting = 'Good evening';

    return `${greeting}! 👋 Welcome to SAITM Canteen!

I'm your AI ordering assistant. I can help you:
- View our menu
- Place an order
- Check item availability

What would you like to do today?`;
}
