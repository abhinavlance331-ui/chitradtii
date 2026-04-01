'use client';

import { useState, useEffect } from 'react';
import { getResolvedPosts, Post, Category } from '@/lib/db';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PartyPopper, CheckCircle2, Calendar, MapPin } from 'lucide-react';

export default function WallOfWins() {
    const [resolvedPosts, setResolvedPosts] = useState<Post[]>([]);
    const [selectedCategory, setSelectedCategory] = useState<Category | 'All'>('All');
    const [sliderPositions, setSliderPositions] = useState<Record<string, number>>({});

    useEffect(() => {
        let cancelled = false;

        const loadWins = async () => {
            const resolved = await getResolvedPosts();
            const positions: Record<string, number> = {};

            resolved.forEach((post: Post) => {
                positions[post.id] = 50;
            });

            if (!cancelled) {
                setResolvedPosts(resolved);
                setSliderPositions(positions);
            }
        };

        void loadWins();

        return () => {
            cancelled = true;
        };
    }, []);

    const categories: Category[] = ['Infrastructure', 'Education', 'Electricity', 'Water', 'Roads', 'Healthcare', 'Other'];

    const filteredPosts = resolvedPosts.filter(post =>
        selectedCategory === 'All' ? true : post.category === selectedCategory
    );

    const handleSliderChange = (postId: string, value: number) => {
        setSliderPositions(prev => ({ ...prev, [postId]: value }));
    };

    const getDaysToResolve = (createdAt: string, resolvedAt?: string) => {
        if (!resolvedAt) return 0;
        const created = new Date(createdAt).getTime();
        const resolved = new Date(resolvedAt).getTime();
        return Math.ceil((resolved - created) / (1000 * 60 * 60 * 24));
    };

    return (
        <div className="min-h-screen bg-background py-8">
            <div className="max-w-6xl mx-auto px-4">
                {/* Header */}
                <div className="mb-8 animate-fade-in">
                    <div className="flex items-center gap-3 mb-2">
                        <PartyPopper className="w-10 h-10 text-primary" />
                        <h2 className="text-4xl font-bold text-foreground">Wall of Wins</h2>
                    </div>
                    <p className="text-muted-foreground mb-4">
                        Celebrating resolved issues and government accountability
                    </p>

                    {/* Stats */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                        <Card className="border-green-500/20 bg-green-500/5">
                            <CardContent className="pt-6">
                                <div className="flex items-center gap-3">
                                    <div className="p-3 bg-green-500/10 rounded-lg">
                                        <CheckCircle2 className="w-6 h-6 text-green-500" />
                                    </div>
                                    <div>
                                        <p className="text-sm text-muted-foreground">Total Resolved</p>
                                        <p className="text-2xl font-bold text-foreground">{resolvedPosts.length}</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardContent className="pt-6">
                                <div className="flex items-center gap-3">
                                    <div className="p-3 bg-blue-500/10 rounded-lg">
                                        <Calendar className="w-6 h-6 text-blue-500" />
                                    </div>
                                    <div>
                                        <p className="text-sm text-muted-foreground">Avg. Resolution Time</p>
                                        <p className="text-2xl font-bold text-foreground">
                                            {resolvedPosts.length > 0
                                                ? Math.round(
                                                    resolvedPosts.reduce((sum, p) => sum + getDaysToResolve(p.createdAt, p.resolvedAt), 0) /
                                                    resolvedPosts.length
                                                )
                                                : 0}{' '}
                                            days
                                        </p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardContent className="pt-6">
                                <div className="flex items-center gap-3">
                                    <div className="p-3 bg-purple-500/10 rounded-lg">
                                        <PartyPopper className="w-6 h-6 text-purple-500" />
                                    </div>
                                    <div>
                                        <p className="text-sm text-muted-foreground">This Month</p>
                                        <p className="text-2xl font-bold text-foreground">
                                            {resolvedPosts.filter(p => {
                                                const resolvedDate = new Date(p.resolvedAt || 0);
                                                const now = new Date();
                                                return resolvedDate.getMonth() === now.getMonth() &&
                                                    resolvedDate.getFullYear() === now.getFullYear();
                                            }).length}
                                        </p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>

                {/* Filters */}
                <div className="mb-8 animate-slide-in">
                    <h3 className="text-sm font-semibold text-foreground mb-3">Filter by Category</h3>
                    <div className="flex flex-wrap gap-2">
                        <Button
                            onClick={() => setSelectedCategory('All')}
                            variant={selectedCategory === 'All' ? 'default' : 'outline'}
                            size="sm"
                            className={selectedCategory === 'All' ? 'bg-primary hover:bg-primary/90' : ''}
                        >
                            All Issues
                        </Button>
                        {categories.map(cat => (
                            <Button
                                key={cat}
                                onClick={() => setSelectedCategory(cat)}
                                variant={selectedCategory === cat ? 'default' : 'outline'}
                                size="sm"
                                className={selectedCategory === cat ? 'bg-primary hover:bg-primary/90' : ''}
                            >
                                {cat}
                            </Button>
                        ))}
                    </div>
                </div>

                {/* Before/After Gallery */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {filteredPosts.map(post => {
                        const beforePhoto = post.photos[0];
                        const afterPhoto = post.resolutionPhoto;
                        const sliderPosition = sliderPositions[post.id] || 50;
                        const daysToResolve = getDaysToResolve(post.createdAt, post.resolvedAt);

                        return (
                            <Card key={post.id} className="card-hover animate-fade-in overflow-hidden">
                                <CardContent className="p-0">
                                    {/* Before/After Comparison */}
                                    {beforePhoto && afterPhoto && (
                                        <div className="relative h-64 bg-muted overflow-hidden">
                                            {/* After Image (Background) */}
                                            <img
                                                src={afterPhoto}
                                                alt="After"
                                                className="absolute inset-0 w-full h-full object-cover"
                                            />

                                            {/* Before Image (Clipped) */}
                                            <div
                                                className="absolute inset-0 overflow-hidden"
                                                style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
                                            >
                                                <img
                                                    src={beforePhoto}
                                                    alt="Before"
                                                    className="absolute inset-0 w-full h-full object-cover"
                                                />
                                            </div>

                                            {/* Slider */}
                                            <div className="absolute inset-0 flex items-center">
                                                <input
                                                    type="range"
                                                    min="0"
                                                    max="100"
                                                    value={sliderPosition}
                                                    onChange={(e) => handleSliderChange(post.id, Number(e.target.value))}
                                                    className="absolute w-full h-full opacity-0 cursor-ew-resize z-10"
                                                />

                                                {/* Slider Line */}
                                                <div
                                                    className="absolute h-full w-1 bg-white shadow-lg"
                                                    style={{ left: `${sliderPosition}%`, transform: 'translateX(-50%)' }}
                                                >
                                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center">
                                                        <div className="flex gap-1">
                                                            <div className="w-0.5 h-4 bg-gray-400"></div>
                                                            <div className="w-0.5 h-4 bg-gray-400"></div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Labels */}
                                            <div className="absolute top-2 left-2 px-2 py-1 bg-black/70 text-white text-xs rounded">
                                                BEFORE
                                            </div>
                                            <div className="absolute top-2 right-2 px-2 py-1 bg-black/70 text-white text-xs rounded">
                                                AFTER
                                            </div>
                                        </div>
                                    )}

                                    {/* Post Info */}
                                    <div className="p-4">
                                        <h3 className="font-semibold text-foreground mb-2">{post.title}</h3>

                                        {post.location && (
                                            <div className="flex items-center gap-1 text-sm text-muted-foreground mb-2">
                                                <MapPin className="w-4 h-4" />
                                                <span>{post.location}</span>
                                            </div>
                                        )}

                                        {post.resolutionNotes && (
                                            <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                                                {post.resolutionNotes}
                                            </p>
                                        )}

                                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                                            <div className="flex items-center gap-1">
                                                <CheckCircle2 className="w-4 h-4 text-green-500" />
                                                <span>Resolved in {daysToResolve} days</span>
                                            </div>
                                            <span>{new Date(post.resolvedAt || '').toLocaleDateString()}</span>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>

                {/* Empty State */}
                {filteredPosts.length === 0 && (
                    <Card className="border-dashed">
                        <CardContent className="text-center py-12">
                            <PartyPopper className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                            <p className="text-muted-foreground mb-2">No resolved issues yet</p>
                            <p className="text-sm text-muted-foreground">
                                Resolved issues will appear here with before/after photos
                            </p>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}
