'use client';

import { useState, useEffect } from 'react';
import { User, getReportedPosts, Post, Category, upvotePost } from '@/lib/db';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import PostCard from './PostCard';
import { TrendingUp, Clock } from 'lucide-react';

interface ReportedPostsPageProps {
    user: User;
    onPostsChange: () => void;
}

function ReportedHeroIllustration() {
    return (
        <svg viewBox="0 0 280 180" className="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <linearGradient id="alertGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FF5722" stopOpacity="0.15" />
                    <stop offset="100%" stopColor="#FF9800" stopOpacity="0.05" />
                </linearGradient>
            </defs>

            {/* Background blob */}
            <ellipse cx="140" cy="90" rx="130" ry="80" fill="url(#alertGrad)" />

            {/* Alert board / sign */}
            <rect x="90" y="30" width="100" height="90" rx="10" fill="white" />
            <rect x="90" y="30" width="100" height="90" rx="10" stroke="#FF5722" strokeWidth="3" />
            <rect x="90" y="30" width="100" height="28" rx="10" fill="#FF5722" />
            <rect x="90" y="48" width="100" height="10" fill="#FF5722" />
            {/* Alert icon */}
            <text x="128" y="52" fontSize="18" fill="white">⚠️</text>
            {/* Lines on board */}
            <rect x="103" y="72" width="74" height="6" rx="3" fill="#FFCCBC" />
            <rect x="103" y="84" width="60" height="6" rx="3" fill="#FFCCBC" />
            <rect x="103" y="96" width="68" height="6" rx="3" fill="#FFCCBC" />
            {/* Board stand */}
            <rect x="133" y="120" width="14" height="30" rx="3" fill="#BDBDBD" />
            <rect x="118" y="148" width="44" height="8" rx="4" fill="#9E9E9E" />

            {/* Person 1 - left, looking at board */}
            <circle cx="65" cy="95" r="14" fill="#FFCC80" />
            <ellipse cx="65" cy="83" rx="14" ry="8" fill="#5D4037" />
            <rect x="55" y="109" width="20" height="30" rx="6" fill="#1565C0" />
            <rect x="47" y="112" width="10" height="5" rx="2" fill="#FFCC80" />
            <rect x="73" y="112" width="10" height="5" rx="2" fill="#FFCC80" />
            <rect x="57" y="137" width="8" height="18" rx="3" fill="#0D47A1" />
            <rect x="68" y="137" width="8" height="18" rx="3" fill="#0D47A1" />

            {/* Person 2 - right, pointing */}
            <circle cx="215" cy="93" r="14" fill="#FFAB91" />
            <ellipse cx="215" cy="81" rx="14" ry="8" fill="#3E2723" />
            <rect x="205" y="107" width="20" height="30" rx="6" fill="#E91E63" />
            {/* Pointing arm */}
            <rect x="195" y="110" width="12" height="6" rx="3" fill="#FFAB91" transform="rotate(-30 195 110)" />
            <rect x="223" y="110" width="12" height="6" rx="3" fill="#FFAB91" />
            <rect x="207" y="135" width="8" height="18" rx="3" fill="#880E4F" />
            <rect x="218" y="135" width="8" height="18" rx="3" fill="#880E4F" />

            {/* Floating notification badges */}
            <circle cx="42" cy="45" r="16" fill="#FF5722" />
            <text x="34" y="51" fontSize="14" fill="white">🔔</text>

            <circle cx="238" cy="40" r="16" fill="#FF9800" />
            <text x="230" y="46" fontSize="14" fill="white">📣</text>

            {/* Stars */}
            <text x="20" y="130" fontSize="12" opacity="0.5">✨</text>
            <text x="248" y="130" fontSize="12" opacity="0.5">✨</text>
            <text x="140" y="170" fontSize="10" opacity="0.4">⭐</text>
        </svg>
    );
}

export default function ReportedPostsPage({ user, onPostsChange }: ReportedPostsPageProps) {
    const [posts, setPosts] = useState<Post[]>([]);
    const [selectedCategory, setSelectedCategory] = useState<Category | 'All'>('All');
    const [sortBy, setSortBy] = useState<'newest' | 'mostUpvotes'>('mostUpvotes');

    useEffect(() => {
        let cancelled = false;

        const loadPosts = async () => {
            const reportedPosts = await getReportedPosts();

            if (!cancelled) {
                setPosts(reportedPosts);
            }
        };

        void loadPosts();

        return () => {
            cancelled = true;
        };
    }, []);

    const categories: Category[] = ['Infrastructure', 'Education', 'Electricity', 'Water', 'Roads', 'Healthcare', 'Other'];

    const filteredPosts = posts.filter(post =>
        selectedCategory === 'All' ? true : post.category === selectedCategory
    );

    const sortedPosts = [...filteredPosts].sort((a, b) => {
        if (sortBy === 'newest') {
            return new Date(b.reportedAt || b.createdAt).getTime() - new Date(a.reportedAt || a.createdAt).getTime();
        } else {
            return b.upvotes - a.upvotes;
        }
    });

    const handleUpvote = async (postId: string) => {
        const updatedPost = await upvotePost(postId, user.id);
        setPosts(previous => previous.map(p => p.id === postId ? updatedPost : p).filter(p => p.isReported));
        onPostsChange();
    };

    const handleRemoveUpvote = async (postId: string) => {
        const updatedPost = await upvotePost(postId, user.id);
        setPosts(previous => previous.map(p => p.id === postId ? updatedPost : p).filter(p => p.isReported));
        onPostsChange();
    };

    const handleDeletePost = (postId: string) => {
        setPosts(prev => prev.filter(p => p.id !== postId));
        onPostsChange();
    };

    const totalUpvotes = posts.reduce((sum, post) => sum + post.upvotes, 0);

    return (
        <div className="min-h-screen bg-background py-8">
            <div className="max-w-6xl mx-auto px-4">

                {/* Hero Header with Illustration */}
                <div className="mb-8 animate-fade-in rounded-2xl overflow-hidden bg-gradient-to-br from-red-50 via-orange-50 to-amber-50 border border-red-100 shadow-sm">
                    <div className="flex flex-col md:flex-row items-center px-6 py-6 gap-4">
                        <div className="flex-1 z-10">
                            <div className="inline-flex items-center gap-2 bg-red-100 text-red-700 text-xs font-semibold px-3 py-1 rounded-full mb-3">
                                <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                                Officially Reported
                            </div>
                            <h2 className="text-3xl font-bold text-gray-800 mb-2">🔥 Reported Issues</h2>
                            <p className="text-gray-500 mb-5 max-w-md">
                                Issues that have reached <span className="font-semibold text-red-600">100+ upvotes</span> and are awaiting government action.
                            </p>

                            {/* Stats row */}
                            <div className="flex flex-wrap gap-4">
                                <div className="flex items-center gap-2 bg-white rounded-xl px-4 py-2 shadow-sm border border-red-100">
                                    <span className="text-2xl">🔥</span>
                                    <div>
                                        <p className="text-xs text-gray-400">Total Reported</p>
                                        <p className="text-xl font-bold text-gray-800">{posts.length}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 bg-white rounded-xl px-4 py-2 shadow-sm border border-blue-100">
                                    <TrendingUp className="w-6 h-6 text-blue-500" />
                                    <div>
                                        <p className="text-xs text-gray-400">Total Upvotes</p>
                                        <p className="text-xl font-bold text-gray-800">{totalUpvotes}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 bg-white rounded-xl px-4 py-2 shadow-sm border border-green-100">
                                    <Clock className="w-6 h-6 text-green-500" />
                                    <div>
                                        <p className="text-xs text-gray-400">Avg. Upvotes</p>
                                        <p className="text-xl font-bold text-gray-800">
                                            {posts.length > 0 ? Math.round(totalUpvotes / posts.length) : 0}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="w-full md:w-64 h-44 flex-shrink-0 animate-float-slow">
                            <ReportedHeroIllustration />
                        </div>
                    </div>
                </div>

                {/* Filters Section */}
                <div className="mb-8 space-y-4 animate-slide-in">
                    <div>
                        <h3 className="text-sm font-semibold text-foreground mb-3">Filter by Category</h3>
                        <div className="flex flex-wrap gap-2">
                            <Button
                                onClick={() => setSelectedCategory('All')}
                                variant={selectedCategory === 'All' ? 'default' : 'outline'}
                                className={selectedCategory === 'All' ? 'bg-primary hover:bg-primary/90' : ''}
                            >
                                All Issues
                            </Button>
                            {categories.map(cat => (
                                <Button
                                    key={cat}
                                    onClick={() => setSelectedCategory(cat)}
                                    variant={selectedCategory === cat ? 'default' : 'outline'}
                                    className={selectedCategory === cat ? 'bg-primary hover:bg-primary/90' : ''}
                                >
                                    {cat}
                                </Button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <h3 className="text-sm font-semibold text-foreground mb-3">Sort By</h3>
                        <div className="flex gap-2">
                            <Button
                                onClick={() => setSortBy('mostUpvotes')}
                                variant={sortBy === 'mostUpvotes' ? 'default' : 'outline'}
                                className={sortBy === 'mostUpvotes' ? 'bg-primary hover:bg-primary/90' : ''}
                            >
                                Most Upvotes
                            </Button>
                            <Button
                                onClick={() => setSortBy('newest')}
                                variant={sortBy === 'newest' ? 'default' : 'outline'}
                                className={sortBy === 'newest' ? 'bg-primary hover:bg-primary/90' : ''}
                            >
                                Recently Reported
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Posts Grid */}
                <div className="space-y-4">
                    {sortedPosts.length === 0 ? (
                        <Card className="border-dashed border-2">
                            <CardContent className="text-center py-14">
                                {/* Empty state illustration */}
                                <svg viewBox="0 0 200 160" className="w-40 h-32 mx-auto mb-4" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <ellipse cx="100" cy="130" rx="70" ry="15" fill="#FF5722" opacity="0.1" />
                                    <circle cx="100" cy="70" r="50" fill="#FFF3E0" />
                                    <circle cx="100" cy="70" r="50" stroke="#FF5722" strokeWidth="3" strokeDasharray="8 4" />
                                    <text x="78" y="82" fontSize="36">🔥</text>
                                    <rect x="60" y="120" width="80" height="10" rx="5" fill="#FFCCBC" />
                                    <rect x="75" y="135" width="50" height="8" rx="4" fill="#FFCCBC" opacity="0.6" />
                                </svg>
                                <p className="text-muted-foreground font-medium mb-1">No reported issues yet.</p>
                                <p className="text-sm text-muted-foreground">
                                    Issues will appear here when they reach <span className="font-semibold text-orange-500">100+ upvotes</span>
                                </p>
                            </CardContent>
                        </Card>
                    ) : (
                        sortedPosts.map(post => (
                            <PostCard
                                key={post.id}
                                post={post}
                                currentUserId={user.id}
                                onUpvote={() => handleUpvote(post.id)}
                                onRemoveUpvote={() => handleRemoveUpvote(post.id)}
                                onDelete={() => handleDeletePost(post.id)}
                            />
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
