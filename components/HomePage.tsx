'use client';

import { useState, useEffect } from 'react';
import { User, getRegularPosts, Post, Category, upvotePost, Token } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import CreatePostForm from './CreatePostForm';
import PostCard from './PostCard';
import { Plus, Filter } from 'lucide-react';
import { toast } from 'sonner';

interface HomePageProps {
  user: User;
  onPostsChange: () => void;
}

// Inline SVG Illustrations
function HeroBannerIllustration() {
  return (
    <svg viewBox="0 0 520 200" className="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="heroGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF6B35" />
          <stop offset="100%" stopColor="#F7C59F" />
        </linearGradient>
      </defs>

      {/* Background blobs */}
      <ellipse cx="450" cy="100" rx="120" ry="90" fill="#FF6B35" opacity="0.08" />
      <ellipse cx="80" cy="150" rx="80" ry="60" fill="#FF6B35" opacity="0.06" />

      {/* City skyline silhouette */}
      <rect x="0" y="140" width="520" height="60" fill="#FF6B35" opacity="0.07" rx="4" />

      {/* Buildings */}
      <rect x="30" y="105" width="35" height="95" rx="3" fill="#FF6B35" opacity="0.15" />
      <rect x="75" y="85" width="45" height="115" rx="3" fill="#FF6B35" opacity="0.12" />
      <rect x="130" y="115" width="30" height="85" rx="3" fill="#FF6B35" opacity="0.10" />
      <rect x="420" y="100" width="40" height="100" rx="3" fill="#FF6B35" opacity="0.12" />
      <rect x="470" y="120" width="30" height="80" rx="3" fill="#FF6B35" opacity="0.10" />

      {/* Main illustration: Person with megaphone */}
      {/* Person body */}
      <circle cx="260" cy="65" r="22" fill="#FFCC80" />
      {/* Hair */}
      <ellipse cx="260" cy="50" rx="22" ry="12" fill="#5D4037" />
      {/* Eyes */}
      <circle cx="253" cy="65" r="3" fill="#4E342E" />
      <circle cx="267" cy="65" r="3" fill="#4E342E" />
      {/* Smile */}
      <path d="M254 73 Q260 79 266 73" stroke="#4E342E" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      {/* Body */}
      <rect x="242" y="87" width="36" height="50" rx="8" fill="#FF5722" />
      {/* Left arm holding megaphone */}
      <rect x="215" y="90" width="30" height="10" rx="5" fill="#FFCC80" />
      {/* Right arm up */}
      <rect x="278" y="88" width="10" height="30" rx="5" fill="#FFCC80" />
      {/* Legs */}
      <rect x="246" y="135" width="12" height="30" rx="5" fill="#1565C0" />
      <rect x="262" y="135" width="12" height="30" rx="5" fill="#1565C0" />
      {/* Shoes */}
      <ellipse cx="252" cy="165" rx="10" ry="5" fill="#212121" />
      <ellipse cx="268" cy="165" rx="10" ry="5" fill="#212121" />

      {/* Megaphone */}
      <polygon points="185,88 215,95 215,105 185,112" fill="#FF8F00" />
      <rect x="170" y="92" width="18" height="16" rx="3" fill="#FFB300" />
      <polygon points="185,88 175,78 175,122 185,112" fill="#FFA000" />
      {/* Sound waves */}
      <path d="M162 96 Q155 100 162 104" stroke="#FF8F00" strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M155 90 Q143 100 155 110" stroke="#FF8F00" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.7" />
      <path d="M148 84 Q130 100 148 116" stroke="#FF8F00" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.4" />

      {/* Floating cards / reports */}
      <rect x="310" y="40" width="80" height="50" rx="8" fill="white" filter="drop-shadow(0 4px 12px rgba(0,0,0,0.1))" />
      <rect x="320" y="52" width="40" height="5" rx="2" fill="#FF5722" opacity="0.7" />
      <rect x="320" y="62" width="55" height="4" rx="2" fill="#BDBDBD" />
      <rect x="320" y="71" width="45" height="4" rx="2" fill="#BDBDBD" />
      <circle cx="374" cy="48" r="8" fill="#FF5722" />
      <text x="371" y="52" fontSize="9" fill="white" fontWeight="bold">!</text>

      <rect x="330" y="105" width="70" height="45" rx="8" fill="white" filter="drop-shadow(0 4px 12px rgba(0,0,0,0.08))" />
      <rect x="340" y="115" width="35" height="4" rx="2" fill="#4CAF50" opacity="0.8" />
      <rect x="340" y="124" width="48" height="3" rx="2" fill="#BDBDBD" />
      <rect x="340" y="132" width="38" height="3" rx="2" fill="#BDBDBD" />
      <circle cx="368" cy="112" r="6" fill="#4CAF50" />
      <text x="365" y="116" fontSize="8" fill="white">✓</text>

      {/* Stars / sparkles */}
      <text x="380" y="35" fontSize="16">✨</text>
      <text x="140" y="50" fontSize="12">⭐</text>
      <text x="480" y="80" fontSize="14">🌟</text>
    </svg>
  );
}

function EmptyStateIllustration() {
  return (
    <svg viewBox="0 0 300 220" className="w-48 h-36 mx-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Clipboard */}
      <rect x="75" y="40" width="150" height="160" rx="12" fill="#F5F5F5" />
      <rect x="75" y="40" width="150" height="160" rx="12" stroke="#E0E0E0" strokeWidth="2" />
      {/* Clipboard top */}
      <rect x="110" y="30" width="80" height="24" rx="6" fill="#BDBDBD" />
      <rect x="135" y="24" width="30" height="14" rx="7" fill="#9E9E9E" />
      {/* Lines on clipboard */}
      <rect x="95" y="80" width="110" height="8" rx="4" fill="#E0E0E0" />
      <rect x="95" y="100" width="90" height="8" rx="4" fill="#E0E0E0" />
      <rect x="95" y="120" width="100" height="8" rx="4" fill="#E0E0E0" />
      <rect x="95" y="140" width="70" height="8" rx="4" fill="#E0E0E0" />
      {/* Magnifying glass */}
      <circle cx="185" cy="155" r="30" fill="white" stroke="#FF5722" strokeWidth="4" />
      <circle cx="185" cy="155" r="22" fill="#FFF3E0" />
      <line x1="207" y1="177" x2="225" y2="195" stroke="#FF5722" strokeWidth="5" strokeLinecap="round" />
      {/* Question mark inside magnifier */}
      <text x="177" y="163" fontSize="22" fill="#FF5722" fontWeight="bold">?</text>
    </svg>
  );
}

export default function HomePage({ user, onPostsChange }: HomePageProps) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<Category | 'All'>('All');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [sortBy, setSortBy] = useState<'newest' | 'mostUpvotes'>('newest');

  useEffect(() => {
    let cancelled = false;

    const loadPosts = async () => {
      const regularPosts = await getRegularPosts();

      if (!cancelled) {
        setPosts(regularPosts);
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
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    } else {
      return b.upvotes - a.upvotes;
    }
  });

  const handlePostCreated = async (token: Token) => {
    setPosts(await getRegularPosts());
    setShowCreateForm(false);
    onPostsChange();
    toast.success('🎫 Complaint Token Issued!', {
      description: `Your token ID: ${token.id} — Save this as your complaint receipt.`,
      duration: 8000,
    });
  };

  const handleUpvote = async (postId: string) => {
    const updatedPost = await upvotePost(postId, user.id);

    // Check if post just became reported
    if (updatedPost.isReported && updatedPost.upvotes === 100) {
      toast.success('🔥 Issue Reported!', {
        description: 'This issue has reached 100 upvotes and moved to Reported section!',
        duration: 5000,
      });
      // Remove from regular posts
      setPosts(await getRegularPosts());
    } else {
      setPosts(previous => previous.map(p => p.id === postId ? updatedPost : p));
    }
    onPostsChange();
  };

  const handleRemoveUpvote = async (postId: string) => {
    const updatedPost = await upvotePost(postId, user.id);
    setPosts(previous => previous.map(p => p.id === postId ? updatedPost : p));
    onPostsChange();
  };

  const handleDeletePost = (postId: string) => {
    setPosts(prev => prev.filter(p => p.id !== postId));
    onPostsChange();
  };

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="max-w-6xl mx-auto px-4">

        {/* Hero Banner */}
        <div className="mb-8 animate-fade-in rounded-2xl overflow-hidden relative bg-gradient-to-br from-orange-50 to-amber-50 border border-orange-100 shadow-sm">
          <div className="flex flex-col md:flex-row items-center px-6 py-6 gap-4">
            <div className="flex-1 z-10">
              <div className="inline-flex items-center gap-2 bg-orange-100 text-orange-700 text-xs font-semibold px-3 py-1 rounded-full mb-3">
                <span className="w-2 h-2 bg-orange-500 rounded-full animate-pulse" />
                Community Driven
              </div>
              <h2 className="text-3xl font-bold text-gray-800 mb-2">Community Issues</h2>
              <p className="text-gray-500 mb-5 max-w-md">
                Report local problems and help fix your community. Reach <span className="font-semibold text-orange-600">100 upvotes</span> to get issues officially reported!
              </p>
              <Button
                onClick={() => setShowCreateForm(true)}
                className="bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white gap-2 shadow-md hover:shadow-lg transition-all duration-200 rounded-xl"
              >
                <Plus className="w-4 h-4" />
                Report New Issue
              </Button>
            </div>
            <div className="w-full md:w-72 h-44 flex-shrink-0 animate-float">
              <HeroBannerIllustration />
            </div>
          </div>
        </div>

        {/* Create Post Form Modal */}
        {showCreateForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in">
            <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Report a Local Issue</CardTitle>
                  <CardDescription>Help your community by reporting what needs fixing</CardDescription>
                </div>
                <button
                  onClick={() => setShowCreateForm(false)}
                  className="text-muted-foreground hover:text-foreground text-2xl transition-colors"
                >
                  ×
                </button>
              </CardHeader>
              <CardContent>
                <CreatePostForm
                  userId={user.id}
                  onPostCreated={handlePostCreated}
                />
              </CardContent>
            </Card>
          </div>
        )}

        {/* Filters Section */}
        <div className="mb-8 space-y-4 animate-slide-in">
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <Filter className="w-4 h-4" />
              Filter by Category
            </h3>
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

          <div>
            <h3 className="text-sm font-semibold text-foreground mb-3">Sort By</h3>
            <div className="flex gap-2">
              <Button
                onClick={() => setSortBy('newest')}
                variant={sortBy === 'newest' ? 'default' : 'outline'}
                size="sm"
                className={sortBy === 'newest' ? 'bg-primary hover:bg-primary/90' : ''}
              >
                Newest First
              </Button>
              <Button
                onClick={() => setSortBy('mostUpvotes')}
                variant={sortBy === 'mostUpvotes' ? 'default' : 'outline'}
                size="sm"
                className={sortBy === 'mostUpvotes' ? 'bg-primary hover:bg-primary/90' : ''}
              >
                Most Upvotes
              </Button>
            </div>
          </div>
        </div>

        {/* Posts Grid */}
        <div className="space-y-4">
          {sortedPosts.length === 0 ? (
            <Card className="border-dashed border-2">
              <CardContent className="text-center py-14">
                <EmptyStateIllustration />
                <p className="text-muted-foreground mt-4 mb-2 font-medium">No issues found in this category.</p>
                <p className="text-sm text-muted-foreground mb-5">Be the first to shine a light on a local problem!</p>
                <Button
                  onClick={() => setShowCreateForm(true)}
                  className="bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white rounded-xl gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Report an Issue
                </Button>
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
