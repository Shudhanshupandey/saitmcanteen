
import { Card } from "@/components/ui/Card";
import { ArrowDown, ArrowUp, LucideIcon } from "lucide-react";

interface StatsCardProps {
    title: string;
    value: string | number;
    icon: LucideIcon;
    trend?: {
        value: number;
        isPositive: boolean;
    };
    description?: string;
    className?: string;
}

export function StatsCard({ title, value, icon: Icon, trend, description, className }: StatsCardProps) {
    return (
        <Card className={`p-6 ${className}`}>
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm font-medium text-gray-500">{title}</p>
                    <h3 className="text-2xl font-bold mt-2">{value}</h3>
                </div>
                <div className="p-3 bg-orange-100 rounded-full">
                    <Icon className="w-6 h-6 text-orange-600" />
                </div>
            </div>
            {(trend || description) && (
                <div className="mt-4 flex items-center text-sm">
                    {trend && (
                        <span className={`flex items-center font-medium ${trend.isPositive ? 'text-green-600' : 'text-red-600'}`}>
                            {trend.isPositive ? <ArrowUp className="w-4 h-4 mr-1" /> : <ArrowDown className="w-4 h-4 mr-1" />}
                            {trend.value}%
                        </span>
                    )}
                    {description && (
                        <span className="text-gray-500 ml-2">{description}</span>
                    )}
                </div>
            )}
        </Card>
    );
}
