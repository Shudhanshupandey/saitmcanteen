'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { ChevronLeft, Upload } from 'lucide-react';
import Link from 'next/link';

export default function AddMenuItemPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Form State
    const [formData, setFormData] = useState({
        name: '',
        price: '',
        category: '',
        prepTime: '10', // Default 10 mins
        description: '',
        isAvailable: true,
        image: '' // Optional URL for now
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            // Validate
            if (!formData.name || !formData.price || !formData.category) {
                throw new Error('Please fill in all required fields');
            }

            const payload = {
                ...formData,
                price: Number(formData.price),
                prepTime: Number(formData.prepTime),
                available: formData.isAvailable // Map back to backend expectation if needed, or backend handles alias
            };

            const res = await api.post('/menu', payload);

            if (res.data.success) {
                router.push('/admin/menu');
                router.refresh();
            } else {
                setError(res.data.error || 'Failed to add item');
            }
        } catch (err: any) {
            setError(err.message || 'Something went wrong');
        } finally {
            setLoading(false);
        }
    };

    const categories = ['Snacks', 'Beverages', 'Meals', 'Desserts', 'Breakfast', 'Fast Food'];

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <div className="flex items-center gap-4">
                <Link href="/admin/menu">
                    <Button variant="ghost" size="sm">
                        <ChevronLeft className="w-4 h-4 mr-1" />
                        Back
                    </Button>
                </Link>
                <h1 className="text-2xl font-bold text-gray-900">Add New Item</h1>
            </div>

            <Card className="p-6">
                <form onSubmit={handleSubmit} className="space-y-6">
                    {error && (
                        <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">
                            {error}
                        </div>
                    )}

                    <div className="space-y-4">
                        <Input
                            label="Item Name"
                            name="name"
                            placeholder="e.g. Veg Burger"
                            value={formData.name}
                            onChange={handleChange}
                            required
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <Input
                                label="Price (₹)"
                                name="price"
                                type="number"
                                placeholder="0"
                                value={formData.price}
                                onChange={handleChange}
                                required
                            />
                            <Input
                                label="Prep Time (mins)"
                                name="prepTime"
                                type="number"
                                placeholder="10"
                                value={formData.prepTime}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                            <select
                                name="category"
                                value={formData.category}
                                onChange={handleChange}
                                className="w-full p-2 border rounded-xl bg-white focus:ring-2 focus:ring-orange-500 outline-none"
                                required
                            >
                                <option value="">Select Category</option>
                                {categories.map(cat => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                            <textarea
                                name="description"
                                rows={3}
                                className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                                placeholder="Brief description of the item..."
                                value={formData.description}
                                onChange={handleChange}
                            />
                        </div>

                        <Input
                            label="Image URL (Optional)"
                            name="image"
                            placeholder="https://..."
                            value={formData.image}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="pt-4 flex gap-4">
                        <Button
                            type="button"
                            variant="outline"
                            className="flex-1"
                            onClick={() => router.back()}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            className="flex-1 bg-orange-600 hover:bg-orange-700 text-white"
                            isLoading={loading}
                        >
                            Create Item
                        </Button>
                    </div>
                </form>
            </Card>
        </div>
    );
}
