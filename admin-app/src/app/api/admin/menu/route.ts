import { NextRequest, NextResponse } from 'next/server';
import {
    getMenu,
    createMenuItem,
    updateMenuItem,
    deleteMenuItem,
    updateMenuItemAvailability
} from '@saitm/db';

// GET - List all menu items (including unavailable)
export async function GET() {
    try {
        const menu = await getMenu();

        return NextResponse.json({
            success: true,
            data: menu,
        });
    } catch (error) {
        console.error('Error fetching menu:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to fetch menu' },
            { status: 500 }
        );
    }
}

// POST - Create new menu item
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { name, description, price, prepTime, category, available, image, recommendedWith, popular } = body;

        // Validate required fields
        if (!name || price === undefined || !category) {
            return NextResponse.json(
                { success: false, error: 'Name, price, and category are required' },
                { status: 400 }
            );
        }

        const item = await createMenuItem({
            name,
            description: description || '',
            price: parseFloat(price),
            prepTime: parseInt(prepTime) || 10,
            category,
            available: available !== false,
            image: image || '',
            recommendedWith: recommendedWith || [],
            popular: popular || false,
        });

        return NextResponse.json({
            success: true,
            data: item,
        });
    } catch (error: any) {
        console.error('Error creating menu item:', error);

        // Handle duplicate key error
        if (error?.code === 11000) {
            return NextResponse.json(
                { success: false, error: 'An item with this name already exists' },
                { status: 400 }
            );
        }

        return NextResponse.json(
            { success: false, error: 'Failed to create menu item' },
            { status: 500 }
        );
    }
}

// PATCH - Update menu item
export async function PATCH(request: NextRequest) {
    try {
        const body = await request.json();
        const { id, ...updates } = body;

        if (!id) {
            return NextResponse.json(
                { success: false, error: 'Item ID is required' },
                { status: 400 }
            );
        }

        // Handle availability toggle specifically
        if (Object.keys(updates).length === 1 && updates.available !== undefined) {
            const success = await updateMenuItemAvailability(id, updates.available);
            if (!success) {
                return NextResponse.json(
                    { success: false, error: 'Item not found' },
                    { status: 404 }
                );
            }
            return NextResponse.json({ success: true });
        }

        const item = await updateMenuItem(id, updates);

        if (!item) {
            return NextResponse.json(
                { success: false, error: 'Item not found' },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            data: item,
        });
    } catch (error) {
        console.error('Error updating menu item:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to update menu item' },
            { status: 500 }
        );
    }
}

// DELETE - Remove menu item
export async function DELETE(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json(
                { success: false, error: 'Item ID is required' },
                { status: 400 }
            );
        }

        const success = await deleteMenuItem(id);

        if (!success) {
            return NextResponse.json(
                { success: false, error: 'Item not found' },
                { status: 404 }
            );
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting menu item:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to delete menu item' },
            { status: 500 }
        );
    }
}
