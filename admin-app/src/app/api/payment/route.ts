import { NextRequest, NextResponse } from 'next/server';

const UPI_ID = process.env.UPI_ID || '9302593483@ptaxis';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { orderId, amount, action } = body as {
            orderId: string;
            amount: number;
            action: 'generate' | 'verify';
        };

        if (action === 'generate') {
            // Generate UPI payment link/details
            const paymentData = {
                upiId: UPI_ID,
                amount,
                orderId,
                note: `SAITM Canteen Order: ${orderId}`,
                // UPI deep link format
                upiLink: `upi://pay?pa=${UPI_ID}&pn=SAITM%20Canteen&am=${amount}&tn=Order%20${orderId}&cu=INR`,
            };

            return NextResponse.json({
                success: true,
                data: paymentData,
            });
        }

        if (action === 'verify') {
            // In a real app, you would integrate with a payment gateway
            // For now, we just acknowledge the payment claim
            const { transactionId } = body;

            if (!transactionId) {
                return NextResponse.json(
                    { success: false, error: 'Transaction ID is required' },
                    { status: 400 }
                );
            }

            // Store payment verification request (admin will manually verify)
            return NextResponse.json({
                success: true,
                data: {
                    message: 'Payment verification request submitted',
                    orderId,
                    transactionId,
                    status: 'PENDING_VERIFICATION',
                },
            });
        }

        return NextResponse.json(
            { success: false, error: 'Invalid action' },
            { status: 400 }
        );
    } catch (error) {
        console.error('Payment error:', error);
        return NextResponse.json(
            { success: false, error: 'Payment processing failed' },
            { status: 500 }
        );
    }
}

export async function GET(request: NextRequest) {
    // Return UPI payment details
    return NextResponse.json({
        success: true,
        data: {
            upiId: UPI_ID,
            payeeName: 'SAITM Canteen',
            instructions: [
                'Open any UPI app (GPay, PhonePe, Paytm, etc.)',
                `Send payment to: ${UPI_ID}`,
                'Add your Order ID in the payment note',
                'Share the Transaction ID after payment',
            ],
        },
    });
}
