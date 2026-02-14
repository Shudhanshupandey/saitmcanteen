import { MenuItem } from '@/types';

/**
 * Smart Food Recommendations System
 * Rule-based recommendation engine for complementary food items
 */

// Recommendation interface
export interface Recommendation {
    item: MenuItem;
    reason: string;
}

// Name-based recommendation mappings (case-insensitive matching)
const NAME_BASED_MAPPINGS: Record<string, string[]> = {
    // Biryani recommendations
    'veg biryani': ['raita', 'chach', 'mango lassi', 'cold drink'],
    'biryani': ['raita', 'chach', 'mango lassi', 'cold drink'],

    // Thali recommendations
    'veg thali': ['lassi', 'buttermilk', 'mango lassi', 'cold coffee'],
    'thali': ['lassi', 'buttermilk', 'mango lassi'],

    // South Indian
    'masala dosa': ['coffee', 'chai', 'cold coffee'],
    'dosa': ['coffee', 'chai', 'sambar'],
    'idli': ['coffee', 'chai', 'cold coffee'],

    // North Indian
    'chole bhature': ['lassi', 'mango lassi', 'cold drink'],
    'paneer butter masala': ['roti', 'naan', 'lassi'],
    'aloo paratha': ['chai', 'lassi', 'curd'],

    // Snacks
    'samosa': ['chai', 'coffee', 'cold drink'],
    'veg sandwich': ['chai', 'coffee', 'cold coffee'],
    'maggi': ['chai', 'cold drink'],
    'pav bhaji': ['lassi', 'cold drink', 'chai'],

    // Beverages - suggest snacks
    'chai': ['samosa', 'veg sandwich', 'maggi'],
    'tea': ['samosa', 'veg sandwich', 'maggi'],
    'coffee': ['veg sandwich', 'samosa', 'maggi'],
    'cold coffee': ['veg sandwich', 'samosa'],
    'mango lassi': ['samosa', 'veg sandwich'],
};

// Category-based fallback mappings
const CATEGORY_BASED_MAPPINGS: Record<string, string[]> = {
    'Rice': ['Beverages'],
    'Meals': ['Beverages'],
    'North Indian': ['Beverages', 'South Indian'],
    'South Indian': ['Beverages'],
    'Snacks': ['Beverages'],
    'Beverages': ['Snacks'],
    'Street Food': ['Beverages'],
};

// Maximum recommendations to return
const MAX_RECOMMENDATIONS = 3;

/**
 * Normalize string for matching (lowercase, trim)
 */
function normalize(str: string): string {
    return str.toLowerCase().trim();
}

/**
 * Find matching items from menu based on search terms
 */
function findMatchingItems(searchTerms: string[], menu: MenuItem[]): MenuItem[] {
    const matches: MenuItem[] = [];

    for (const term of searchTerms) {
        const normalizedTerm = normalize(term);

        for (const item of menu) {
            if (!item.available) continue;

            const normalizedName = normalize(item.name);

            // Check if item name contains the search term
            if (normalizedName.includes(normalizedTerm) || normalizedTerm.includes(normalizedName)) {
                if (!matches.find(m => m.id === item.id)) {
                    matches.push(item);
                }
            }
        }
    }

    return matches;
}

/**
 * Find items by category
 */
function findItemsByCategory(categories: string[], menu: MenuItem[]): MenuItem[] {
    const matches: MenuItem[] = [];

    for (const category of categories) {
        for (const item of menu) {
            if (!item.available) continue;
            if (normalize(item.category) === normalize(category)) {
                if (!matches.find(m => m.id === item.id)) {
                    matches.push(item);
                }
            }
        }
    }

    return matches;
}

/**
 * Get recommendations for a selected item
 * @param selectedItem - The item the user selected
 * @param menu - Full available menu
 * @param excludeIds - Item IDs to exclude (e.g., items already in cart)
 * @returns Array of recommended items with reasons
 */
export function getRecommendations(
    selectedItem: MenuItem,
    menu: MenuItem[],
    excludeIds: string[] = []
): Recommendation[] {
    const recommendations: Recommendation[] = [];
    const normalizedName = normalize(selectedItem.name);

    // 1. Try name-based mappings first (highest priority)
    let searchTerms: string[] = [];

    // Check for exact or partial match in name mappings
    for (const [key, values] of Object.entries(NAME_BASED_MAPPINGS)) {
        if (normalizedName.includes(key) || key.includes(normalizedName)) {
            searchTerms = values;
            break;
        }
    }

    if (searchTerms.length > 0) {
        const matchedItems = findMatchingItems(searchTerms, menu);

        for (const item of matchedItems) {
            if (item.id === selectedItem.id) continue;
            if (excludeIds.includes(item.id)) continue;

            recommendations.push({
                item,
                reason: `Goes great with ${selectedItem.name}`,
            });

            if (recommendations.length >= MAX_RECOMMENDATIONS) break;
        }
    }

    // 2. If not enough recommendations, use category-based fallback
    if (recommendations.length < MAX_RECOMMENDATIONS) {
        const fallbackCategories = CATEGORY_BASED_MAPPINGS[selectedItem.category] || ['Beverages'];
        const categoryItems = findItemsByCategory(fallbackCategories, menu);

        for (const item of categoryItems) {
            if (item.id === selectedItem.id) continue;
            if (excludeIds.includes(item.id)) continue;
            if (recommendations.find(r => r.item.id === item.id)) continue;

            recommendations.push({
                item,
                reason: `Popular with ${selectedItem.category} items`,
            });

            if (recommendations.length >= MAX_RECOMMENDATIONS) break;
        }
    }

    return recommendations;
}

/**
 * Get recommendations for multiple selected items
 * @param selectedItems - Array of items in cart
 * @param menu - Full available menu
 * @returns Unique recommendations based on all items
 */
export function getRecommendationsForCart(
    selectedItems: { menuItemId: string; name: string }[],
    menu: MenuItem[]
): Recommendation[] {
    const allRecommendations: Recommendation[] = [];
    const selectedIds = selectedItems.map(i => i.menuItemId);

    for (const selected of selectedItems) {
        const menuItem = menu.find(m => m.id === selected.menuItemId);
        if (!menuItem) continue;

        const itemRecs = getRecommendations(menuItem, menu, selectedIds);

        for (const rec of itemRecs) {
            if (!allRecommendations.find(r => r.item.id === rec.item.id)) {
                allRecommendations.push(rec);
            }
        }
    }

    // Return top recommendations
    return allRecommendations.slice(0, MAX_RECOMMENDATIONS);
}

/**
 * Format recommendation as a friendly string for AI response
 */
export function formatRecommendationText(recommendations: Recommendation[]): string {
    if (recommendations.length === 0) return '';

    const items = recommendations.map(r =>
        `**${r.item.name}** (₹${r.item.price}, ${r.item.prepTime} min)`
    );

    if (items.length === 1) {
        return `Would you like to add ${items[0]} with your order?`;
    }

    const lastItem = items.pop();
    return `Would you like to add ${items.join(', ')} or ${lastItem} with your order?`;
}
