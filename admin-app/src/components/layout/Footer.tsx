import Link from 'next/link';
import { cn } from '@/lib/utils';
import { Heart } from 'lucide-react';

export default function Footer() {
    return (
        <footer className="py-8 mt-auto border-t border-white/5 relative bg-transparent">
            {/* Gradient Divider */}
            <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-orange-500/20 to-transparent" />

            <div className="container-main">
                <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                    {/* Copyright */}
                    <div className="text-center md:text-left">
                        <p className="text-sm text-slate-500">
                            © {new Date().getFullYear()} SAITM Canteen. All rights reserved.
                        </p>
                    </div>

                    {/* Links (Optional, can be added later) */}
                    {/* <div className="flex gap-6 text-sm text-slate-400">
                        <Link href="/privacy" className="hover:text-orange-400 transition-colors">Privacy</Link>
                        <Link href="/terms" className="hover:text-orange-400 transition-colors">Terms</Link>
                    </div> */}

                    {/* Made by */}
                    <div className="flex items-center gap-2 group cursor-default">
                        <span className="text-sm text-slate-500">
                            Made with
                        </span>
                        <Heart className="w-4 h-4 text-red-500 fill-red-500 animate-pulse" />
                        <span className="text-sm text-slate-500">
                            by
                        </span>
                        <span className="text-sm font-semibold bg-gradient-to-r from-orange-400 to-amber-400 bg-clip-text text-transparent group-hover:from-orange-300 group-hover:to-amber-300 transition-all">
                            Shudhanshu Pandey
                        </span>
                    </div>
                </div>
            </div>
        </footer>
    );
}
