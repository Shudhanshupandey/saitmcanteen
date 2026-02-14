import { google } from 'googleapis';
import { MenuItem, Order, OrderStatus, PaymentStatus, AnalyticsData, OrderItem, StudentDetails } from '@/types';
import { generateOrderId, generatePaymentId } from './utils';

// Initialize Google Sheets API
function getGoogleSheets() {
    const credentials = JSON.parse(process.env.GOOGLE_SHEETS_CREDENTIALS || '{}');

    const auth = new google.auth.GoogleAuth({
        credentials,
        scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    return google.sheets({ version: 'v4', auth });
}

const SPREADSHEET_ID = process.env.SPREADSHEET_ID;

// Sheet names
const SHEETS = {
    MENU: 'Menu',
    ORDERS: 'Orders',
    PAYMENTS: 'Payments',
};

// ====== MENU OPERATIONS ======

export async function getMenu(): Promise<MenuItem[]> {
    const sheets = getGoogleSheets();

    try {
        const response = await sheets.spreadsheets.values.get({
            spreadsheetId: SPREADSHEET_ID,
            range: `${SHEETS.MENU}!A2:H`,
        });

        const rows = response.data.values || [];

        return rows.map((row) => ({
            id: row[0] || '',
            name: row[1] || '',
            description: row[2] || '',
            price: parseFloat(row[3]) || 0,
            prepTime: parseInt(row[4]) || 10,
            category: row[5] || 'General',
            available: row[6]?.toLowerCase() === 'true',
            image: row[7] || '',
        }));
    } catch (error) {
        console.error('Error fetching menu:', error);
        return [];
    }
}

export async function getAvailableMenu(): Promise<MenuItem[]> {
    const menu = await getMenu();
    return menu.filter(item => item.available);
}

export async function updateMenuItemAvailability(itemId: string, available: boolean): Promise<boolean> {
    const sheets = getGoogleSheets();
    const menu = await getMenu();
    const rowIndex = menu.findIndex(item => item.id === itemId);

    if (rowIndex === -1) return false;

    try {
        await sheets.spreadsheets.values.update({
            spreadsheetId: SPREADSHEET_ID,
            range: `${SHEETS.MENU}!G${rowIndex + 2}`,
            valueInputOption: 'RAW',
            requestBody: {
                values: [[available.toString()]],
            },
        });
        return true;
    } catch (error) {
        console.error('Error updating menu item:', error);
        return false;
    }
}

// ====== ORDER OPERATIONS ======

export async function createOrder(
    studentDetails: StudentDetails,
    items: OrderItem[],
    totalAmount: number,
    estimatedReadyTime: string,
    paymentMethod: any = 'UPI', // Type 'any' to avoid circular dependency if PaymentMethod not exported or just string
    walletAmountUsed: number = 0,
    upiAmountUsed: number = 0
): Promise<Order | null> {
    const sheets = getGoogleSheets();
    const orderId = generateOrderId();
    const now = new Date().toISOString();

    const order: Order = {
        id: orderId,
        studentDetails,
        items,
        totalAmount,
        status: 'PENDING',
        paymentStatus: 'PENDING',
        paymentMethod: paymentMethod as any,
        walletAmountUsed,
        upiAmountUsed,
        createdAt: now,
        updatedAt: now,
        estimatedReadyTime,
    };

    try {
        await sheets.spreadsheets.values.append({
            spreadsheetId: SPREADSHEET_ID,
            range: `${SHEETS.ORDERS}!A:N`, // Extended range
            valueInputOption: 'RAW',
            requestBody: {
                values: [[
                    orderId,
                    studentDetails.name,
                    studentDetails.mobile,
                    studentDetails.rollNumber,
                    JSON.stringify(items),
                    totalAmount,
                    order.status,
                    order.paymentStatus,
                    now,
                    now,
                    estimatedReadyTime,
                    '', // TransactionID
                    paymentMethod,
                    walletAmountUsed,
                    upiAmountUsed
                ]],
            },
        });

        return order;
    } catch (error) {
        console.error('Error creating order:', error);
        return null;
    }
}

export async function getOrderById(orderId: string): Promise<Order | null> {
    const sheets = getGoogleSheets();

    try {
        const response = await sheets.spreadsheets.values.get({
            spreadsheetId: SPREADSHEET_ID,
            range: `${SHEETS.ORDERS}!A2:L`,
        });

        const rows = response.data.values || [];
        const row = rows.find((r) => r[0] === orderId);

        if (!row) return null;

        return parseOrderRow(row);
    } catch (error) {
        console.error('Error fetching order:', error);
        return null;
    }
}

export async function getOrdersByStatus(status?: OrderStatus): Promise<Order[]> {
    const sheets = getGoogleSheets();

    try {
        const response = await sheets.spreadsheets.values.get({
            spreadsheetId: SPREADSHEET_ID,
            range: `${SHEETS.ORDERS}!A2:L`,
        });

        const rows = response.data.values || [];
        let orders = rows.map(parseOrderRow);

        if (status) {
            orders = orders.filter(order => order.status === status);
        }

        // Sort by creation date, newest first
        return orders.sort((a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
    } catch (error) {
        console.error('Error fetching orders:', error);
        return [];
    }
}

export async function getActiveOrders(): Promise<Order[]> {
    const allOrders = await getOrdersByStatus();
    return allOrders.filter(order =>
        ['CONFIRMED', 'PREPARING', 'READY'].includes(order.status)
    );
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<boolean> {
    const sheets = getGoogleSheets();

    try {
        const response = await sheets.spreadsheets.values.get({
            spreadsheetId: SPREADSHEET_ID,
            range: `${SHEETS.ORDERS}!A2:L`,
        });

        const rows = response.data.values || [];
        const rowIndex = rows.findIndex((r) => r[0] === orderId);

        if (rowIndex === -1) return false;

        const now = new Date().toISOString();

        // Update status (column G = index 7) and updatedAt (column J = index 10)
        await sheets.spreadsheets.values.batchUpdate({
            spreadsheetId: SPREADSHEET_ID,
            requestBody: {
                valueInputOption: 'RAW',
                data: [
                    {
                        range: `${SHEETS.ORDERS}!G${rowIndex + 2}`,
                        values: [[status]],
                    },
                    {
                        range: `${SHEETS.ORDERS}!J${rowIndex + 2}`,
                        values: [[now]],
                    },
                ],
            },
        });

        return true;
    } catch (error) {
        console.error('Error updating order status:', error);
        return false;
    }
}

export async function updatePaymentStatus(
    orderId: string,
    paymentStatus: PaymentStatus,
    transactionId?: string
): Promise<boolean> {
    const sheets = getGoogleSheets();

    try {
        const response = await sheets.spreadsheets.values.get({
            spreadsheetId: SPREADSHEET_ID,
            range: `${SHEETS.ORDERS}!A2:L`,
        });

        const rows = response.data.values || [];
        const rowIndex = rows.findIndex((r) => r[0] === orderId);

        if (rowIndex === -1) return false;

        const now = new Date().toISOString();

        // Update payment status and transaction ID
        await sheets.spreadsheets.values.batchUpdate({
            spreadsheetId: SPREADSHEET_ID,
            requestBody: {
                valueInputOption: 'RAW',
                data: [
                    {
                        range: `${SHEETS.ORDERS}!H${rowIndex + 2}`,
                        values: [[paymentStatus]],
                    },
                    {
                        range: `${SHEETS.ORDERS}!J${rowIndex + 2}`,
                        values: [[now]],
                    },
                    {
                        range: `${SHEETS.ORDERS}!L${rowIndex + 2}`,
                        values: [[transactionId || '']],
                    },
                ],
            },
        });

        // If payment completed, also update order status to CONFIRMED
        if (paymentStatus === 'COMPLETED') {
            await updateOrderStatus(orderId, 'CONFIRMED');
        }

        // Record payment in Payments sheet
        if (transactionId) {
            const order = await getOrderById(orderId);
            if (order) {
                await sheets.spreadsheets.values.append({
                    spreadsheetId: SPREADSHEET_ID,
                    range: `${SHEETS.PAYMENTS}!A:E`,
                    valueInputOption: 'RAW',
                    requestBody: {
                        values: [[
                            generatePaymentId(),
                            orderId,
                            order.totalAmount,
                            paymentStatus,
                            now,
                        ]],
                    },
                });
            }
        }

        return true;
    } catch (error) {
        console.error('Error updating payment status:', error);
        return false;
    }
}

// ====== ANALYTICS OPERATIONS ======

export async function getAnalytics(period: 'today' | 'week' | 'month' | 'year'): Promise<AnalyticsData> {
    const orders = await getOrdersByStatus();

    const now = new Date();
    let startDate: Date;

    switch (period) {
        case 'today':
            startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            break;
        case 'week':
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            break;
        case 'month':
            startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            break;
        case 'year':
            startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
            break;
    }

    const filteredOrders = orders.filter(order => {
        const orderDate = new Date(order.createdAt);
        return orderDate >= startDate && order.paymentStatus === 'COMPLETED';
    });

    // Calculate total sales
    const totalSales = filteredOrders.reduce((sum, order) => sum + order.totalAmount, 0);
    const totalOrders = filteredOrders.length;

    // Calculate top items
    const itemCounts: Record<string, { count: number; revenue: number }> = {};
    filteredOrders.forEach(order => {
        order.items.forEach(item => {
            if (!itemCounts[item.name]) {
                itemCounts[item.name] = { count: 0, revenue: 0 };
            }
            itemCounts[item.name].count += item.quantity;
            itemCounts[item.name].revenue += item.price * item.quantity;
        });
    });

    const topItems = Object.entries(itemCounts)
        .map(([name, data]) => ({ name, ...data }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

    // Calculate peak hours
    const hourCounts: Record<string, number> = {};
    filteredOrders.forEach(order => {
        const hour = new Date(order.createdAt).getHours();
        const hourKey = `${hour.toString().padStart(2, '0')}:00`;
        hourCounts[hourKey] = (hourCounts[hourKey] || 0) + 1;
    });

    const peakHours = Object.entries(hourCounts)
        .map(([hour, orders]) => ({ hour, orders }))
        .sort((a, b) => b.orders - a.orders);

    return {
        totalSales,
        totalOrders,
        topItems,
        peakHours,
        period,
    };
}

// ====== HELPER FUNCTIONS ======

function parseOrderRow(row: string[]): Order {
    return {
        id: row[0] || '',
        studentDetails: {
            name: row[1] || '',
            mobile: row[2] || '',
            rollNumber: row[3] || '',
        },
        items: JSON.parse(row[4] || '[]') as OrderItem[],
        totalAmount: parseFloat(row[5]) || 0,
        status: (row[6] || 'PENDING') as OrderStatus,
        paymentStatus: (row[7] || 'PENDING') as PaymentStatus,
        createdAt: row[8] || '',
        updatedAt: row[9] || '',
        estimatedReadyTime: row[10] || '',
        transactionId: row[11] || undefined,
        paymentMethod: (row[12] || 'UPI') as any,
        walletAmountUsed: parseFloat(row[13]) || 0,
        upiAmountUsed: parseFloat(row[14]) || 0,
    };
}

// ====== SHEET INITIALIZATION ======

export async function initializeSheets(): Promise<boolean> {
    const sheets = getGoogleSheets();

    try {
        // Check if spreadsheet exists and has required sheets
        const spreadsheet = await sheets.spreadsheets.get({
            spreadsheetId: SPREADSHEET_ID,
        });

        const existingSheets = spreadsheet.data.sheets?.map(s => s.properties?.title) || [];
        const requiredSheets = Object.values(SHEETS);
        const missingSheets = requiredSheets.filter(s => !existingSheets.includes(s));

        if (missingSheets.length > 0) {
            // Create missing sheets
            await sheets.spreadsheets.batchUpdate({
                spreadsheetId: SPREADSHEET_ID,
                requestBody: {
                    requests: missingSheets.map(title => ({
                        addSheet: { properties: { title } },
                    })),
                },
            });

            // Add headers to new sheets
            const headerData = [
                {
                    range: `${SHEETS.MENU}!A1:H1`,
                    values: [['ID', 'Name', 'Description', 'Price', 'PrepTime', 'Category', 'Available', 'Image']],
                },
                {
                    range: `${SHEETS.ORDERS}!A1:L1`,
                    values: [['OrderID', 'StudentName', 'Mobile', 'RollNumber', 'Items', 'Total', 'Status', 'PaymentStatus', 'CreatedAt', 'UpdatedAt', 'EstimatedReady', 'TransactionID']],
                },
                {
                    range: `${SHEETS.PAYMENTS}!A1:E1`,
                    values: [['PaymentID', 'OrderID', 'Amount', 'Status', 'Timestamp']],
                },
            ];

            for (const data of headerData) {
                if (missingSheets.includes(data.range.split('!')[0])) {
                    await sheets.spreadsheets.values.update({
                        spreadsheetId: SPREADSHEET_ID,
                        range: data.range,
                        valueInputOption: 'RAW',
                        requestBody: { values: data.values },
                    });
                }
            }
        }

        return true;
    } catch (error) {
        console.error('Error initializing sheets:', error);
        return false;
    }
}
