'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PlusCircle, Edit, Trash2, ToggleLeft, ToggleRight, Search } from 'lucide-react';
import Link from 'next/link';
import { onMenuUpdate } from '@/lib/socket';

export default function AdminMenuPage() {
    const [items, setItems] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        fetchMenu();

        // Socket Listener
        const unsubMenuUpdate = onMenuUpdate(() => {
            fetchMenu();
        });

        return () => {
            unsubMenuUpdate();
        };
    }, []);

    const fetchMenu = async () => {
        console.log('[DEBUG] Fetching menu...'); // Debug log
        // Don't set loading to true on background updates to avoid flicker
        if (items.length === 0) setLoading(true);
        try {
            const res = await api.get('/menu?admin=true'); // Ensure we get all items including unavailable
            console.log('[DEBUG] Menu fetch response:', res.data); // Debug log
            if (res.data.success) {
                setItems(res.data.data);
            }
        } catch (error) {
            console.error('[DEBUG] Failed to fetch menu:', error);
        } finally {
            console.log('[DEBUG] Menu fetch finished'); // Debug log
            setLoading(false);
        }
    };

    const toggleAvailability = async (id: string, currentStatus: boolean, name: string) => {
        // No optimistic update - wait for server
        const newStatus = !currentStatus;
        try {
            const res = await api.patch(`/menu/${id}`, { available: newStatus });

            if (res.data.success) {
                // Update local state with server response or manually if valid
                setItems(prev => prev.map(item =>
                    item.id === id ? { ...item, available: newStatus } : item
                ));
            } else {
                console.error('Failed to toggle:', res.data.error);
                alert(`Failed to update ${name}: ${res.data.error}`);
                fetchMenu(); // Re-sync on error
            }
        } catch (error) {
            console.error('Failed to toggle availability:', error);
            alert(`Error updating ${name}`);
            fetchMenu();
        }
    };

    const deleteItem = async (id: string, name: string) => {
        if (!confirm(`Are you sure you want to delete "${name}"? This cannot be undone.`)) return;

        try {
            // No optimistic deletion
            const res = await api.delete(`/menu/${id}`);

            if (res.data.success) {
                setItems(prev => prev.filter(item => item.id !== id));
            } else {
                console.error('Failed to delete:', res.data.error);
                alert(`Failed to delete ${name}: ${res.data.error}`);
            }
        } catch (error) {
            console.error('Failed to delete item:', error);
            alert(`Error deleting ${name}`);
        }
    };

    const filteredItems = items.filter(item =>
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.category.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h1 className="text-2xl font-bold text-gray-900">Menu Management</h1>
                <Link href="/admin/menu/add">
                    <Button className="bg-orange-600 hover:bg-orange-700 text-white">
                        <PlusCircle className="w-5 h-5 mr-2" />
                        Add New Item
                    </Button>
                </Link>
            </div>

            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                    type="text"
                    placeholder="Search menu items..."
                    className="w-full pl-10 pr-4 py-2 border rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            {loading ? (
                <div className="text-center py-12">Loading menu...</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredItems.map((item) => (
                        <Card key={item.id} className="overflow-hidden">
                            <div className="h-48 w-full bg-gray-100 relative overflow-hidden flex items-center justify-center">
                                {/* Emoji Fallback Background */}
                                <div className="absolute inset-0 flex items-center justify-center bg-orange-100">
                                    <span className="text-5xl">🍽️</span>
                                </div>

                                {item.image && (
                                    <img
                                        src={item.image}
                                        alt={item.name}
                                        className="w-full h-full object-cover relative z-10"
                                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                    />
                                )}
                            </div>
                            <div className="p-4">
                                <div className="flex justify-between items-start mb-2">
                                    <div>
                                        <h3 className="font-bold text-lg">{item.name}</h3>
                                        <p className="text-sm text-gray-500">{item.category}</p>
                                    </div>
                                    <span className="font-bold text-orange-600">₹{item.price}</span>
                                </div>
                                <p className="text-sm text-gray-600 mb-4 line-clamp-2">{item.description}</p>

                                <div className="flex items-center justify-between mt-4 pt-4 border-t">
                                    <button
                                        onClick={() => toggleAvailability(item.id, item.available, item.name)}
                                        className={`flex items-center gap-2 text-sm font-medium ${item.available ? 'text-green-600' : 'text-gray-400'}`}
                                        disabled={loading}
                                    >
                                        {item.available ? <ToggleRight className="w-6 h-6" /> : <ToggleLeft className="w-6 h-6" />}
                                        {item.available ? 'Available' : 'Unavailable'}
                                    </button>

                                    <button
                                        onClick={() => deleteItem(item.id, item.name)}
                                        className="text-red-500 hover:text-red-700 p-2"
                                        title="Delete Item"
                                        disabled={loading}
                                    >
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
