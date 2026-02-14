'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { UtensilsCrossed, Clock, CreditCard, Bell, ArrowRight, Smartphone } from 'lucide-react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { Button } from '@/components/ui/Button';
import OrderTracker from '@/components/OrderTracker';

// Dynamic import to avoid SSR issues with chat
const ChatContainer = dynamic(() => import('@/components/chat/ChatContainer'), {
  ssr: false,
  loading: () => (
    <div className="h-[600px] bg-slate-50 rounded-lg border shadow-sm flex items-center justify-center">
      <div className="text-muted-foreground">Loading chat...</div>
    </div>
  ),
});

import { Suspense } from 'react';

function HomeContent() {
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [cartMessage, setCartMessage] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    const cartOrder = searchParams.get('cartOrder');
    if (cartOrder) {
      setCartMessage(decodeURIComponent(cartOrder));
      // Clear the URL param without a full reload
      router.replace('/', { scroll: false });
    }
  }, [searchParams, router]);

  const handleOrderComplete = (orderId: string) => {
    console.log("Order Completed:", orderId);
    if (orderId && orderId !== 'new_order') {
      // Small delay to allow the chat to show the confirmation message before opening the tracker
      setTimeout(() => {
        setActiveOrderId(orderId);
      }, 1500);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Active Order Tracker Overlay/Section */}
      {activeOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in">
          <div className="w-full max-w-md relative">
            <OrderTracker
              orderId={activeOrderId}
              onClose={() => setActiveOrderId(null)}
            />
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="py-12 lg:py-20">
        <div className="container-main">
          <div className="grid lg:grid-cols-2 gap-12 text-center lg:text-left">
            {/* Left Column - Order Food Info */}
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                Canteen Open Now
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900">
                Order Food
                <span className="block text-orange-600">
                  Skip the Queue
                </span>
              </h1>

              <p className="text-lg text-slate-600 max-w-xl mx-auto lg:mx-0">
                Say goodbye to long queues! Order your favorite food from SAITM Canteen
                using our AI assistant and get real-time updates when it&apos;s ready.
              </p>

              {/* Features */}
              <div className="grid grid-cols-2 gap-6 pt-4">
                {[
                  { icon: <Clock className="w-5 h-5" />, text: "Real-time Tracking" },
                  { icon: <CreditCard className="w-5 h-5" />, text: "UPI Payment" },
                  { icon: <Bell className="w-5 h-5" />, text: "Instant Alerts" },
                  { icon: <Smartphone className="w-5 h-5" />, text: "Mobile Friendly" },
                ].map((feature, i) => (
                  <div key={i} className="flex items-center gap-3 text-slate-600">
                    <div className="w-10 h-10 rounded-lg bg-orange-50 flex items-center justify-center text-orange-600">
                      {feature.icon}
                    </div>
                    <span className="text-sm font-medium">{feature.text}</span>
                  </div>
                ))}
              </div>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 pt-4 justify-center lg:justify-start">
                <Link href="/menu">
                  <Button size="lg" className="w-full sm:w-auto bg-orange-600 hover:bg-orange-700 text-white">
                    <UtensilsCrossed className="w-4 h-4 mr-2" />
                    View Menu
                  </Button>
                </Link>
                <Link href="/admin">
                  <Button variant="outline" size="lg" className="w-full sm:w-auto">
                    Admin Panel
                  </Button>
                </Link>
              </div>
            </div>

            {/* Right Column - Chat */}
            <div className="lg:pl-8 order-2">
              <ChatContainer
                embedded={true}
                onOrderComplete={handleOrderComplete}
                initialCartMessage={cartMessage}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-slate-50 border-y">
        <div className="container-main">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { value: "500+", label: "Happy Students" },
              { value: "15+", label: "Menu Items" },
              { value: "5 min", label: "Avg. Wait Time" },
              { value: "4.8★", label: "Rating" },
            ].map((stat, i) => (
              <div key={i}>
                <div className="text-3xl font-bold text-slate-900 mb-1">{stat.value}</div>
                <div className="text-sm text-slate-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <HomeContent />
    </Suspense>
  );
}

