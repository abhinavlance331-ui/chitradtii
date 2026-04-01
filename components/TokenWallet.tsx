'use client';

import { useState, useEffect } from 'react';
import { User, Token, getUserTokens } from '@/lib/db';
import { Ticket, CheckCircle2, Clock, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';

interface TokenWalletProps {
    user: User;
}

const CATEGORY_COLORS: Record<string, string> = {
    Infrastructure: 'from-orange-500/20 to-orange-600/10 border-orange-500/30 text-orange-400',
    Education: 'from-blue-500/20 to-blue-600/10 border-blue-500/30 text-blue-400',
    Electricity: 'from-yellow-500/20 to-yellow-600/10 border-yellow-500/30 text-yellow-400',
    Water: 'from-cyan-500/20 to-cyan-600/10 border-cyan-500/30 text-cyan-400',
    Roads: 'from-stone-500/20 to-stone-600/10 border-stone-500/30 text-stone-400',
    Healthcare: 'from-red-500/20 to-red-600/10 border-red-500/30 text-red-400',
    Other: 'from-purple-500/20 to-purple-600/10 border-purple-500/30 text-purple-400',
};

const CATEGORY_ICONS: Record<string, string> = {
    Infrastructure: '🏗️',
    Education: '📚',
    Electricity: '⚡',
    Water: '💧',
    Roads: '🛣️',
    Healthcare: '❤️',
    Other: '📋',
};

function TokenCard({ token }: { token: Token }) {
    const [copied, setCopied] = useState(false);
    const colorClass = CATEGORY_COLORS[token.category] || CATEGORY_COLORS['Other'];
    const icon = CATEGORY_ICONS[token.category] || '📋';

    const handleCopy = () => {
        navigator.clipboard.writeText(token.id).then(() => {
            setCopied(true);
            toast.success('Token ID copied!');
            setTimeout(() => setCopied(false), 2000);
        });
    };

    const formattedDate = new Date(token.issuedAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });

    return (
        <div
            className={`relative rounded-2xl border bg-gradient-to-br ${colorClass} p-5 transition-all duration-300 hover:scale-[1.01] hover:shadow-lg`}
        >
            {/* Ticket perforation dots */}
            <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-background border border-border" />
            <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-4 h-4 rounded-full bg-background border border-border" />

            <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                    <span className="text-2xl flex-shrink-0">{icon}</span>
                    <div className="min-w-0">
                        <p className="font-semibold text-foreground truncate text-sm">{token.postTitle}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{token.category} · {formattedDate}</p>
                    </div>
                </div>

                {/* Status badge */}
                <div className="flex-shrink-0">
                    {token.status === 'active' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full bg-green-500/20 text-green-400 border border-green-500/30">
                            <Clock className="w-3 h-3" />
                            Active
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full bg-muted text-muted-foreground border border-border">
                            <CheckCircle2 className="w-3 h-3" />
                            Redeemed
                        </span>
                    )}
                </div>
            </div>

            {/* Dashed divider */}
            <div className="my-4 border-t border-dashed border-current opacity-20" />

            {/* Token ID row */}
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-widest mb-0.5">Token ID</p>
                    <p className="font-mono font-bold text-lg tracking-wider text-foreground">{token.id}</p>
                </div>
                <button
                    onClick={handleCopy}
                    className="p-2 rounded-lg bg-background/50 hover:bg-background/80 border border-border/50 transition-all"
                    title="Copy token ID"
                >
                    {copied ? (
                        <Check className="w-4 h-4 text-green-400" />
                    ) : (
                        <Copy className="w-4 h-4 text-muted-foreground" />
                    )}
                </button>
            </div>
        </div>
    );
}

export default function TokenWallet({ user }: TokenWalletProps) {
    const [tokens, setTokens] = useState<Token[]>([]);

    useEffect(() => {
        let cancelled = false;

        const loadTokens = async () => {
            const nextTokens = await getUserTokens(user.id);

            if (!cancelled) {
                setTokens(nextTokens);
            }
        };

        void loadTokens();

        return () => {
            cancelled = true;
        };
    }, [user.id]);

    return (
        <div className="min-h-screen bg-background py-8">
            <div className="max-w-3xl mx-auto px-4">

                {/* Header */}
                <div className="mb-8 animate-fade-in">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                            <Ticket className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                            <h2 className="text-3xl font-bold text-foreground">Worker Token Wallet</h2>
                            <p className="text-muted-foreground text-sm">Tokens earned by resolving community issues and hitting worker reward milestones.</p>
                        </div>
                    </div>

                    {/* Stats bar */}
                    <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4">
                        <div className="rounded-xl bg-card border border-border p-4 text-center">
                            <p className="text-3xl font-bold text-primary">{tokens.length}</p>
                            <p className="text-xs text-muted-foreground mt-1">Total Tokens</p>
                        </div>
                        <div className="rounded-xl bg-card border border-border p-4 text-center">
                            <p className="text-3xl font-bold text-green-400">
                                {tokens.filter(t => t.status === 'active').length}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">Active</p>
                        </div>
                        <div className="rounded-xl bg-card border border-border p-4 text-center col-span-2 sm:col-span-1">
                            <p className="text-3xl font-bold text-muted-foreground">
                                {tokens.filter(t => t.status === 'redeemed').length}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">Redeemed</p>
                        </div>
                    </div>
                </div>

                {/* Token list */}
                {tokens.length === 0 ? (
                    <div className="text-center py-20 rounded-2xl border border-dashed border-border bg-card/50">
                        <Ticket className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-40" />
                        <p className="text-lg font-semibold text-foreground mb-1">No tokens yet</p>
                        <p className="text-muted-foreground text-sm">
                            Resolve 10 community issues to earn your first token!
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {tokens.map((token, i) => (
                            <div
                                key={token.id}
                                style={{ animationDelay: `${i * 60}ms` }}
                                className="animate-fade-in"
                            >
                                <TokenCard token={token} />
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
