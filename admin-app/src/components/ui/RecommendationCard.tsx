'use client';

import { Plus, Clock, IndianRupee } from 'lucide-react';
import { MenuItem } from '@/types';

interface RecommendationCardProps {
    item: MenuItem;
    reason?: string;
    onAdd: (item: MenuItem) => void;
}

export function RecommendationCard({ item, reason, onAdd }: RecommendationCardProps) {
    return (
        <div className="flex items-center justify-between p-3 bg-[rgba(255,255,255,0.02)] rounded-[14px] border border-[rgba(255,255,255,0.04)] hover:shadow-lg transition-all group">
            <div className="flex-1 min-w-0">
                <h4 className="font-medium text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                    {item.name}
                </h4>
                <div className="flex items-center gap-3 mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    <span className="flex items-center gap-1">
                        <IndianRupee className="w-3 h-3" />
                        {item.price}
                    </span>
                    <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {item.prepTime} min
                    </span>
                </div>
                {reason && (
                    <p className="text-xs text-[rgba(255,187,115,0.9)] mt-1 truncate">
                        {reason}
                    </p>
                )}
            </div>

            <button
                onClick={() => onAdd(item)}
                className="ml-3 flex-shrink-0 w-9 h-9 rounded-full gradient-accent flex items-center justify-center text-white shadow-sm transform-gpu group-hover:scale-105 transition-transform"
                aria-label={`Add ${item.name}`}
            >
                <Plus className="w-4 h-4" />
            </button>
        </div>
    );
}

interface RecommendationPanelProps {
    recommendations: { item: MenuItem; reason?: string }[];
    onAdd: (item: MenuItem) => void;
    onSkip: () => void;
    forItem?: string;
}

export function RecommendationPanel({
    recommendations,
    onAdd,
    onSkip,
    forItem
}: RecommendationPanelProps) {
    if (recommendations.length === 0) return null;

    return (
        <div className="mt-3 p-4 bg-[rgba(255,255,255,0.02)] rounded-[16px] border border-[rgba(255,255,255,0.04)] animate-fade-in">
            <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                    <span className="text-lg">✨</span>
                    Recommended Add-ons
                    {forItem && (
                        <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                            with your {forItem}
                        </span>
                    )}
                </h3>
                <button
                    onClick={onSkip}
                    className="text-xs" style={{ color: 'var(--text-muted)' }}
                >
                    Skip
                </button>
            </div>

            <div className="space-y-2">
                {recommendations.map((rec) => (
                    <RecommendationCard
                        key={rec.item.id}
                        item={rec.item}
                        reason={rec.reason}
                        onAdd={onAdd}
                    />
                ))}
            </div>
        </div>
    );
}
