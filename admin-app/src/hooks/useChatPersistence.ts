import { useState, useEffect } from 'react';
import { ChatMessage, ChatContext } from '@/types';

const STORAGE_KEY = 'saitm_canteen_chat_state';
const EXPIRY_TIME = 2 * 60 * 60 * 1000; // 2 hours

interface PersistedState {
    messages: ChatMessage[];
    chatContext: Partial<ChatContext>;
    cartSynced: boolean;
    timestamp: number;
}

export function useChatPersistence() {
    const [isLoaded, setIsLoaded] = useState(false);

    const saveChatState = (
        messages: ChatMessage[],
        chatContext: Partial<ChatContext>,
        cartSynced: boolean,
        inhibitSave: boolean = false
    ) => {
        if (inhibitSave) return;
        try {
            const state: PersistedState = {
                messages,
                chatContext,
                cartSynced,
                timestamp: Date.now(),
            };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (error) {
            console.error('Failed to save chat state:', error);
        }
    };

    const loadChatState = (): PersistedState | null => {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (!stored) return null;

            const state: PersistedState = JSON.parse(stored);
            const now = Date.now();

            // Check for expiry
            if (now - state.timestamp > EXPIRY_TIME) {
                localStorage.removeItem(STORAGE_KEY);
                return null;
            }

            return state;
        } catch (error) {
            console.error('Failed to load chat state:', error);
            return null;
        }
    };

    const clearChatState = () => {
        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch (error) {
            console.error('Failed to clear chat state:', error);
        }
    };

    return {
        saveChatState,
        loadChatState,
        clearChatState,
        isLoaded,
        setIsLoaded
    };
}
