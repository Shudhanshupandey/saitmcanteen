import { NextRequest, NextResponse } from 'next/server';
import { getRecommendations, getRecommendationsForCart } from '@/lib/recommendations';
import { MenuItem } from '@/types';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { itemId, itemName, menu, cartItems } = body;

        if (!menu || !Array.isArray(menu)) {
            return NextResponse.json(
                { success: false, error: 'Menu is required' },
                { status: 400 }
            );
        }

        let recommendations;

        // If cart items provided, get recommendations for the cart
        if (cartItems && Array.isArray(cartItems) && cartItems.length > 0) {
            recommendations = getRecommendationsForCart(cartItems, menu as MenuItem[]);
        }
        // If single item provided, get recommendations for that item
        else if (itemId || itemName) {
            const selectedItem = menu.find((m: MenuItem) =>
                m.id === itemId || m.name.toLowerCase() === itemName?.toLowerCase()
            );

            if (!selectedItem) {
                return NextResponse.json(
                    { success: false, error: 'Item not found in menu' },
                    { status: 404 }
                );
            }

            recommendations = getRecommendations(selectedItem, menu as MenuItem[]);
        } else {
            return NextResponse.json(
                { success: false, error: 'Either itemId, itemName, or cartItems is required' },
                { status: 400 }
            );
        }

        return NextResponse.json({
            success: true,
            data: {
                recommendations: recommendations.map(r => ({
                    item: r.item,
                    reason: r.reason,
                })),
            },
        });
    } catch (error) {
        console.error('Error fetching recommendations:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to fetch recommendations' },
            { status: 500 }
        );
    }
}
