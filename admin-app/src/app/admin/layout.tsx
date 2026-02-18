import AdminSidebar from '@/components/admin/Sidebar';
import AdminSocketListener from '@/components/admin/AdminSocketListener';
import { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Admin Dashboard | SAITM Canteen',
    description: 'Manage menu items, orders and users',
};

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="flex min-h-screen bg-slate-50">
            <AdminSocketListener />
            <AdminSidebar className="hidden md:flex fixed h-full" />
            <main className="flex-1 md:ml-64 p-8">
                <div className="max-w-7xl mx-auto">
                    {children}
                </div>
            </main>
        </div>
    );
}
