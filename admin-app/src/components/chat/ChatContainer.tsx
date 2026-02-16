'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, MessageSquare, ChevronDown, X, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { RecommendationPanel } from '@/components/ui/RecommendationCard';
import { ChatMessage as ChatMessageType, MenuItem, Recommendation, ChatContext } from '@/types';
import { cn } from '@/lib/utils';
import { useCart } from '@/context/CartContext';
import { useChatPersistence } from '@/hooks/useChatPersistence';
import { useAuth } from '@/context/AuthContext';

interface ChatContainerProps {
    onOrderComplete?: (orderId: string) => void;
    embedded?: boolean;
    initialCartMessage?: string | null;
}

export default function ChatContainer({ onOrderComplete, embedded = false, initialCartMessage }: ChatContainerProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMessageType[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [menu, setMenu] = useState<MenuItem[]>([]);
    const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
    const [recommendationForItem, setRecommendationForItem] = useState<string>('');
    const [showRecommendations, setShowRecommendations] = useState(false);
    const [walletBalance, setWalletBalance] = useState<number | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const [chatContext, setChatContext] = useState<Partial<ChatContext>>({});
    const { items: cartItems, clearCart, getCartTotal } = useCart();
    const { refreshUser, updateWalletBalance } = useAuth();
    const [cartSynced, setCartSynced] = useState(false);
    const hasSentInitialCartMessage = useRef(false);
    const { saveChatState, loadChatState, clearChatState } = useChatPersistence();

    useEffect(() => {
        fetchMenu();
        fetchWalletBalance();

        let socketUnsubscribe: (() => void) | undefined;

        // Real-time menu updates
        import('@/lib/socket').then(({ onMenuUpdate }) => {
            if (!isResettingRef.current) {
                socketUnsubscribe = onMenuUpdate(() => {
                    console.log('Chat: Menu updated, refetching...');
                    fetchMenu();
                });
            }
        });

        const persistedState = loadChatState();
        if (persistedState) {
            setMessages(persistedState.messages);
            setChatContext(persistedState.chatContext);
            setCartSynced(persistedState.cartSynced);

            // Check if last message was from user (meaning response was interrupted)
            const lastMsg = persistedState.messages[persistedState.messages.length - 1];
            if (lastMsg && lastMsg.role === 'user') {
                const errorMessage: ChatMessageType = {
                    id: (Date.now()).toString(),
                    role: 'assistant',
                    content: "It seems your last request was interrupted. Please try saying that again.",
                    timestamp: new Date().toISOString(),
                };
                setMessages(prev => [...prev, errorMessage]);
            }
        } else {
            setMessages([{
                id: '1',
                role: 'assistant',
                content: getGreeting(),
                timestamp: new Date().toISOString(),
            }]);
        }

        return () => {
            if (socketUnsubscribe) socketUnsubscribe();
        };
    }, []);

    // Save chat state whenever it changes
    // Save chat state whenever it changes
    useEffect(() => {
        if (messages.length > 0) {
            saveChatState(messages, chatContext, cartSynced, isResettingRef.current);
        }
    }, [messages, chatContext, cartSynced]);

    useEffect(() => {
        if (isOpen) {
            scrollToBottom();
        }
    }, [messages, showRecommendations, isOpen]);

    // Sync cart items with AI when chat opens
    useEffect(() => {
        if (isOpen && cartItems.length > 0 && !cartSynced && messages.length > 0) {
            const cartSummary = cartItems
                .map(item => `${item.name} x${item.quantity}`)
                .join(', ');
            const cartMsg = `I have these items in my cart: ${cartSummary}. Total: ₹${getCartTotal()}. I'd like to place this order.`;

            // Auto-send the cart as a user message
            setInput(cartMsg);
            setCartSynced(true);
        }
    }, [isOpen, cartItems, cartSynced, messages.length, getCartTotal]);

    // Auto-send initialCartMessage from /cart page
    useEffect(() => {
        if (initialCartMessage && messages.length > 0 && !hasSentInitialCartMessage.current) {
            hasSentInitialCartMessage.current = true;
            setCartSynced(true);

            // Use a slight delay to ensure the UI is ready and greeting is shown
            setTimeout(() => {
                const autoMessage: ChatMessageType = {
                    id: Date.now().toString(),
                    role: 'user',
                    content: initialCartMessage,
                    timestamp: new Date().toISOString(),
                };

                // Add message to UI
                setMessages(prev => [...prev, autoMessage]);
                setIsLoading(true);
                setShowRecommendations(false);

                // Trigger API call directly
                submitMessageToApi(initialCartMessage);
            }, 800);
        }
    }, [initialCartMessage, messages.length]);

    // Flag to prevent saving state during reset
    const isResettingRef = useRef(false);

    const submitMessageToApi = async (text: string) => {
        try {
            // Use current wallet balance from state if available, otherwise fallback to context
            const currentBalance = walletBalance !== null ? walletBalance : chatContext.walletBalance;

            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: text,
                    context: {
                        ...chatContext,
                        walletBalance: currentBalance,
                        messages: messages.map(m => ({ role: m.role, content: m.content })),
                    },
                }),
            });

            const data = await response.json();

            if (data.success) {
                const assistantMessage: ChatMessageType = {
                    id: (Date.now() + 1).toString(),
                    role: 'assistant',
                    content: data.data.message,
                    timestamp: new Date().toISOString(),
                };

                // Only update messages if we are not in the middle of a reset
                if (!isResettingRef.current) {
                    setMessages(prev => [...prev, assistantMessage]);
                }

                if (data.data.context) {
                    setChatContext(data.data.context);
                    if (data.data.context.walletBalance !== undefined) {
                        setWalletBalance(data.data.context.walletBalance);
                    }
                }

                const currentStep = data.data.context?.orderStep;
                if (currentStep === 'confirmation' || currentStep === 'payment') {
                    await detectItemAndFetchRecommendations(text, data.data.message);
                }

                if (data.data.context?.orderStep === 'completed' || data.data.orderCompleted) {
                    // Extract Order ID from message or response
                    const orderId = data.data.orderId || (data.data.message.match(/Order ID: \*\*([A-Za-z0-9-]+)\*\*/) ? data.data.message.match(/Order ID: \*\*([A-Za-z0-9-]+)\*\*/)[1] : null);

                    // Set resetting flag to true to prevent useEffect from saving state
                    isResettingRef.current = true;

                    // 1. Clear Persistence & Cart
                    console.log('[Chat] Order completed, clearing cart...');
                    clearCart();
                    clearChatState();

                    // 2. Reset Component State 
                    setChatContext({});
                    setCartSynced(false);

                    // Refresh wallet balance to reflect deduction
                    console.log('[ChatContainer] Order Complete. New Balance from API:', data.data.newWalletBalance);
                    if (data.data.newWalletBalance !== undefined) {
                        updateWalletBalance(data.data.newWalletBalance);
                        // Force a refresh as well to ensure consistency
                        refreshUser();
                    } else {
                        console.warn('[ChatContainer] newWalletBalance missing in response. Calling refreshUser().');
                        refreshUser();
                    }

                    const newGreeting: ChatMessageType = {
                        id: Date.now().toString(),
                        role: 'assistant',
                        content: getGreeting(),
                        timestamp: new Date().toISOString(),
                    };

                    if (onOrderComplete && orderId) {
                        // Notify parent component (likely to redirect or show tracker)
                        onOrderComplete(orderId);

                        // Reset chat UI after a delay
                        setTimeout(() => {
                            setMessages([newGreeting]);
                            isResettingRef.current = false; // Re-enable saving
                            // Ensure persistence is cleared again just in case
                            clearChatState();
                        }, 1000);
                    } else {
                        // If no handler, just reset immediately
                        setTimeout(() => {
                            setMessages([newGreeting]);
                            isResettingRef.current = false;
                            clearChatState();
                        }, 2000); // Give user time to read the success message
                    }
                }

            } else {
                throw new Error(data.error || 'Failed to get response');
            }
        } catch (error) {
            const errorMessage: ChatMessageType = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: "I'm sorry, I'm having trouble processing your request. Please try again.",
                timestamp: new Date().toISOString(),
            };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
            if (inputRef.current) inputRef.current.focus();
        }
    };

    const fetchWalletBalance = async () => {
        try {
            const response = await fetch('/api/wallet?action=balance');
            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setWalletBalance(data.data.walletBalance);
                }
            }
        } catch (error) {
            console.log('Wallet not available:', error);
        }
    };

    const fetchMenu = async () => {
        try {
            const response = await fetch('/api/menu');
            const data = await response.json();
            if (data.success) {
                setMenu(data.data);
            }
        } catch (error) {
            console.error('Failed to fetch menu:', error);
        }
    };

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const getGreeting = () => {
        const hour = new Date().getHours();
        let greeting = 'Hello';
        if (hour < 12) greeting = 'Good morning';
        else if (hour < 17) greeting = 'Good afternoon';
        else greeting = 'Good evening';

        return `${greeting}! 👋 Welcome to **SAITM Canteen**!

I'm your AI ordering assistant. I can help you:
• **View our menu** - Just say "show menu"
• **Place an order** - Tell me what you'd like
• **Track your order** - Share your order ID

What would you like to do today?`;
    };

    const detectItemAndFetchRecommendations = async (userMessage: string, aiResponse: string) => {
        if (menu.length === 0) return;

        const combinedText = `${userMessage} ${aiResponse}`.toLowerCase();

        for (const item of menu) {
            const itemNameLower = item.name.toLowerCase();
            if (combinedText.includes(itemNameLower) &&
                (combinedText.includes('order') ||
                    combinedText.includes('want') ||
                    combinedText.includes('add') ||
                    combinedText.includes('get') ||
                    combinedText.includes('give'))) {

                try {
                    const response = await fetch('/api/recommendations', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            itemName: item.name,
                            menu: menu,
                        }),
                    });

                    const data = await response.json();
                    if (data.success && data.data.recommendations.length > 0) {
                        setRecommendations(data.data.recommendations);
                        setRecommendationForItem(item.name);
                        setShowRecommendations(true);
                    }
                } catch (error) {
                    console.error('Failed to fetch recommendations:', error);
                }
                break;
            }
        }
    };

    const handleAddRecommendation = (item: MenuItem) => {
        const addMessage = `Add ${item.name} to my order`;
        setInput(addMessage);
        setShowRecommendations(false);
        setRecommendations([]);

        setTimeout(() => {
            const form = document.querySelector('form');
            if (form) {
                form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
            }
        }, 100);
    };

    const handleSkipRecommendations = () => {
        setShowRecommendations(false);
        setRecommendations([]);
        setRecommendationForItem('');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const userInputText = input.trim();
        const userMessage: ChatMessageType = {
            id: Date.now().toString(),
            role: 'user',
            content: userInputText,
            timestamp: new Date().toISOString(),
        };

        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);
        setShowRecommendations(false);

        await submitMessageToApi(userInputText);
    };

    const quickActions = [
        { label: '📋 Show Menu', message: 'Show me the menu' },
        { label: '🛒 Place Order', message: 'I want to place an order' },
        { label: '📍 Track Order', message: 'Track my order' },
    ];

    if (embedded) {
        return (
            <div className="flex flex-col h-full w-full bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b bg-slate-50">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 shadow-sm">
                            <Bot className="h-6 w-6" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-slate-900">Ordering Assistant</h3>
                            <div className="flex items-center gap-1.5">
                                <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                                </span>
                                <p className="text-xs text-slate-500 font-medium">Online</p>
                            </div>
                        </div>
                    </div>
                    {walletBalance !== null && (
                        <div className="flex items-center gap-1.5 bg-white border px-3 py-1.5 rounded-full shadow-sm">
                            <Wallet className="w-3.5 h-3.5 text-orange-600" />
                            <span className="text-xs font-bold text-slate-700">₹{walletBalance}</span>
                        </div>
                    )}
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
                    {messages.map((message) => (
                        <ChatMessage key={message.id} message={message} />
                    ))}

                    {showRecommendations && recommendations.length > 0 && (
                        <div className="ml-11 animate-in slide-in-from-bottom-2 duration-300">
                            <RecommendationPanel
                                recommendations={recommendations}
                                onAdd={handleAddRecommendation}
                                onSkip={handleSkipRecommendations}
                                forItem={recommendationForItem}
                            />
                        </div>
                    )}

                    {isLoading && (
                        <div className="flex items-center gap-3 animate-in fade-in duration-300">
                            <div className="h-8 w-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 shrink-0">
                                <Bot className="h-4 w-4" />
                            </div>
                            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-2xl p-3 shadow-sm rounded-tl-none">
                                <Loader2 className="h-3 w-3 animate-spin text-orange-600" />
                                <span className="text-xs text-slate-500 font-medium">AI is typing...</span>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Quick Actions */}
                {messages.length <= 1 && (
                    <div className="px-4 pb-2 bg-slate-50/50">
                        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                            {quickActions.map((action) => (
                                <button
                                    key={action.label}
                                    onClick={() => setInput(action.message)}
                                    className="whitespace-nowrap px-3 py-1.5 text-xs font-medium bg-white hover:bg-orange-50 text-slate-600 hover:text-orange-600 border border-slate-200 hover:border-orange-200 rounded-full transition-colors shadow-sm"
                                >
                                    {action.label}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Input */}
                <div className="p-4 border-t bg-white">
                    <form onSubmit={handleSubmit} className="flex gap-2 relative">
                        <input
                            ref={inputRef}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Type a message..."
                            className="flex-1 rounded-xl border border-slate-200 pl-4 pr-10 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 shadow-sm bg-slate-50 focus:bg-white transition-all"
                            disabled={isLoading}
                        />
                        <Button
                            type="submit"
                            disabled={!input.trim() || isLoading}
                            className="absolute right-1.5 top-1.5 h-8 w-8 p-0 rounded-lg bg-orange-600 hover:bg-orange-700 text-white shadow-sm flex items-center justify-center transition-transform hover:scale-105 active:scale-95 disabled:hover:scale-100 disabled:opacity-50"
                        >
                            <Send className="h-4 w-4" />
                        </Button>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <>
            {/* Floating Toggle Button */}
            {!isOpen && (
                <Button
                    onClick={() => setIsOpen(true)}
                    size="lg"
                    className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full shadow-lg bg-orange-600 hover:bg-orange-700 text-white"
                >
                    <MessageSquare className="h-6 w-6" />
                </Button>
            )}

            {/* Chat Panel */}
            <div className={cn(
                "fixed bottom-6 right-6 z-50 w-[90vw] sm:w-[400px] bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col transition-all duration-300 origin-bottom-right",
                isOpen ? "scale-100 opacity-100" : "scale-0 opacity-0 pointer-events-none"
            )}
                style={{ height: '600px', maxHeight: '80vh' }}
            >
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b bg-slate-50">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600">
                            <Bot className="h-6 w-6" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-slate-900">Ordering Assistant</h3>
                            <p className="text-xs text-slate-500">Online</p>
                        </div>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)}>
                        <X className="h-5 w-5 text-slate-500" />
                    </Button>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-white">
                    {messages.map((message) => (
                        <div
                            key={message.id}
                            className={cn(
                                "flex gap-3",
                                message.role === 'user' ? "flex-row-reverse" : "flex-row"
                            )}
                        >
                            <div className={cn(
                                "h-8 w-8 rounded-full flex items-center justify-center shrink-0",
                                message.role === 'user' ? "bg-slate-200" : "bg-orange-100 text-orange-600"
                            )}>
                                {message.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                            </div>
                            <div className={cn(
                                "rounded-lg p-3 max-w-[80%] text-sm",
                                message.role === 'user' ? "bg-slate-100 text-slate-900" : "bg-white border border-slate-200 text-slate-800 shadow-sm"
                            )}>
                                <div className="whitespace-pre-wrap">
                                    <MessageContent content={message.content} />
                                </div>
                            </div>
                        </div>
                    ))}

                    {showRecommendations && recommendations.length > 0 && (
                        <div className="ml-11">
                            <RecommendationPanel
                                recommendations={recommendations}
                                onAdd={handleAddRecommendation}
                                onSkip={handleSkipRecommendations}
                                forItem={recommendationForItem}
                            />
                        </div>
                    )}

                    {isLoading && (
                        <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600">
                                <Bot className="h-4 w-4" />
                            </div>
                            <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-3 shadow-sm">
                                <Loader2 className="h-3 w-3 animate-spin text-orange-600" />
                                <span className="text-xs text-slate-500">Typing...</span>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="p-4 border-t bg-white">
                    <form onSubmit={handleSubmit} className="flex gap-2">
                        <input
                            ref={inputRef}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Type a message..."
                            className="flex-1 rounded-md border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                            disabled={isLoading}
                        />
                        <Button type="submit" disabled={!input.trim() || isLoading} className="bg-orange-600 hover:bg-orange-700">
                            <Send className="h-4 w-4" />
                        </Button>
                    </form>
                </div>
            </div>
        </>
    );
}

function ChatMessage({ message }: { message: ChatMessageType }) {
    const isUser = message.role === 'user';

    return (
        <div className={cn(
            "flex gap-3 animate-fade-in group",
            isUser ? "flex-row-reverse" : "flex-row"
        )}>
            {/* Avatar */}
            <div className={cn(
                "w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-xs shadow-md border border-white/5",
                isUser
                    ? "bg-slate-200 text-slate-700"
                    : "bg-orange-100 text-orange-600"
            )}>
                {isUser ? (
                    <User className="h-4 w-4" />
                ) : (
                    <Bot className="h-4 w-4" />
                )}
            </div>

            {/* Message Content */}
            <div className={cn(
                "flex flex-col max-w-[85%]",
                isUser ? "items-end" : "items-start"
            )}>
                <div className={cn(
                    "px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm relative",
                    isUser
                        ? "bg-white text-slate-900 rounded-tr-sm border border-slate-200"
                        : "bg-white text-slate-800 border border-slate-200 rounded-tl-sm"
                )}>
                    <div className="whitespace-pre-wrap">
                        <MessageContent content={message.content} />
                    </div>
                </div>
                <span className="text-[10px] text-slate-400 mt-1 px-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {new Date(message.timestamp).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit'
                    })}
                </span>
            </div>
        </div>
    );
}

function MessageContent({ content }: { content: string }) {
    return (
        <>
            {content.split('\n').map((line, i) => {
                const boldPattern = /\*\*(.*?)\*\*/g;
                if (line.trim().startsWith('•') || line.trim().startsWith('-')) {
                    return (
                        <div key={i} className="flex gap-2 my-1">
                            <span className="text-orange-500">•</span>
                            <span dangerouslySetInnerHTML={{
                                __html: line.replace(/^[•-]\s*/, '').replace(boldPattern, '<strong>$1</strong>')
                            }} />
                        </div>
                    );
                }
                return (
                    <p key={i} className="mb-1 last:mb-0" dangerouslySetInnerHTML={{
                        __html: line.replace(boldPattern, '<strong>$1</strong>')
                    }} />
                );
            })}
        </>
    );
}
