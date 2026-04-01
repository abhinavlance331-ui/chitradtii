'use client';

import { useEffect, useState } from 'react';
import { addComment, Comment, deleteComment, deletePost, getUserById, Post, User } from '@/lib/db';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  ArrowBigDown, ArrowBigUp, ChevronLeft, ChevronRight, MapPin, MessageSquare,
  Send, Share2, Trash2, X,
} from 'lucide-react';
import { toast } from 'sonner';

interface PostCardProps {
  post: Post;
  currentUserId: string;
  onUpvote: () => void | Promise<void>;
  onRemoveUpvote: () => void | Promise<void>;
  onDelete?: () => void | Promise<void>;
}

export default function PostCard({ post, currentUserId, onUpvote, onRemoveUpvote, onDelete }: PostCardProps) {
  const [isAnimating, setIsAnimating] = useState(false);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState<Comment[]>(post.comments || []);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [author, setAuthor] = useState<User | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [commentAuthors, setCommentAuthors] = useState<Record<string, User | null>>({});

  const hasUpvoted = post.userUpvotes.includes(currentUserId);
  const progressPercentage = Math.min((post.upvotes / 100) * 100, 100);
  const isOwner = post.userId === currentUserId;

  useEffect(() => {
    setComments(post.comments || []);
  }, [post.comments]);

  useEffect(() => {
    let cancelled = false;

    const loadUsers = async () => {
      const uniqueIds = [...new Set([post.userId, currentUserId, ...comments.map(comment => comment.userId)])];
      const users = await Promise.all(
        uniqueIds.map(async userId => [userId, await getUserById(userId)] as const),
      );

      if (cancelled) {
        return;
      }

      const userMap = Object.fromEntries(users);
      setAuthor(userMap[post.userId] || null);
      setCurrentUser(userMap[currentUserId] || null);
      setCommentAuthors(userMap);
    };

    void loadUsers();

    return () => {
      cancelled = true;
    };
  }, [comments, currentUserId, post.userId]);

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      Infrastructure: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20',
      Education: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
      Electricity: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20',
      Water: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
      Roads: 'bg-gray-500/10 text-gray-600 dark:text-gray-400 border-gray-500/20',
      Healthcare: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20',
      Other: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
    };

    return colors[category] || colors.Other;
  };

  const handleVote = async () => {
    setIsAnimating(true);

    try {
      if (hasUpvoted) {
        await onRemoveUpvote();
      } else {
        await onUpvote();
      }
    } finally {
      setTimeout(() => setIsAnimating(false), 300);
    }
  };

  const formatNumber = (num: number) => {
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return num.toString();
  };

  const formatTimeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  const nextPhoto = () => setCurrentPhotoIndex(previous => (previous + 1) % post.photos.length);
  const prevPhoto = () => setCurrentPhotoIndex(previous => (previous - 1 + post.photos.length) % post.photos.length);

  const handleAddComment = async () => {
    if (!commentText.trim()) return;

    try {
      const newComment = await addComment(post.id, currentUserId, commentText);
      setComments(previous => [...previous, newComment]);
      setCommentText('');
    } catch {
      toast.error('Failed to add comment');
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    await deleteComment(post.id, commentId, currentUserId);
    setComments(previous => previous.filter(comment => comment.id !== commentId));
  };

  const handleDeletePost = async () => {
    const success = await deletePost(post.id, currentUserId);

    if (success) {
      toast.success('Post deleted successfully');
      await onDelete?.();
    } else {
      toast.error('Failed to delete post');
    }

    setShowDeleteConfirm(false);
  };

  return (
    <Card className={`card-hover animate-fade-in overflow-hidden ${post.isReported ? 'border-l-4 border-l-primary bg-primary/5' : ''}`}>
      <div className="flex gap-2 p-3">
        <div className="flex min-w-[40px] flex-col items-center gap-1 pt-1">
          <button
            onClick={() => void handleVote()}
            className={`vote-button rounded-sm p-1 ${
              hasUpvoted ? 'text-primary' : 'text-muted-foreground hover:bg-primary/10 hover:text-primary'
            } ${isAnimating ? 'animate-upvote' : ''}`}
            aria-label={hasUpvoted ? 'Remove upvote' : 'Upvote'}
          >
            <ArrowBigUp className={`h-6 w-6 ${hasUpvoted ? 'fill-current' : ''}`} />
          </button>

          <span className={`text-sm font-bold ${hasUpvoted ? 'text-primary' : 'text-foreground'}`}>
            {formatNumber(post.upvotes)}
          </span>

          <button
            className="vote-button rounded-sm p-1 text-muted-foreground hover:bg-blue-500/10 hover:text-blue-500"
            aria-label="Downvote (disabled)"
            disabled
          >
            <ArrowBigDown className="h-6 w-6" />
          </button>
        </div>

        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${getCategoryColor(post.category)}`}>
                {post.category}
              </span>
              <span>•</span>
              <span>Posted by {author?.name || 'Anonymous'}</span>
              <span>•</span>
              <span>{new Date(post.createdAt).toLocaleDateString()}</span>
              {post.isReported && (
                <>
                  <span>•</span>
                  <span className="rounded-full border border-primary/30 bg-primary/20 px-2 py-0.5 text-xs font-semibold text-primary">
                    REPORTED
                  </span>
                </>
              )}
            </div>

            {isOwner && (
              <div className="relative">
                {showDeleteConfirm ? (
                  <div className="animate-fade-in flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2 py-1 dark:border-red-800 dark:bg-red-950/30">
                    <span className="text-xs font-medium text-red-600 dark:text-red-400">Delete post?</span>
                    <button
                      onClick={() => void handleDeletePost()}
                      className="rounded bg-red-500 px-2 py-0.5 text-xs font-medium text-white transition-colors hover:bg-red-600"
                    >
                      Yes
                    </button>
                    <button
                      onClick={() => setShowDeleteConfirm(false)}
                      className="px-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowDeleteConfirm(true)}
                    className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/30"
                    title="Delete your post"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Delete</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <h3 className="mb-2 cursor-pointer text-lg font-semibold text-foreground transition-colors hover:text-primary">
            {post.title}
          </h3>

          {post.location && (
            <div className="mb-2 flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" />
              <span>{post.location}</span>
            </div>
          )}

          <p className="mb-3 line-clamp-3 text-sm text-foreground/80">
            {post.description}
          </p>

          {post.photos.length > 0 && (
            <div className="mb-3">
              <div className="relative overflow-hidden rounded-lg bg-muted">
                <img
                  src={post.photos[currentPhotoIndex]}
                  alt={`Issue photo ${currentPhotoIndex + 1}`}
                  className="max-h-96 w-full object-contain"
                />
                {post.photos.length > 1 && (
                  <>
                    <button
                      onClick={prevPhoto}
                      className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white transition-all hover:bg-black/70"
                      aria-label="Previous photo"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      onClick={nextPhoto}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white transition-all hover:bg-black/70"
                      aria-label="Next photo"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                    <div className="absolute bottom-2 right-2 rounded-full bg-black/70 px-2 py-1 text-xs text-white">
                      {currentPhotoIndex + 1} / {post.photos.length}
                    </div>
                  </>
                )}
              </div>

              {post.photos.length > 1 && (
                <div className="mt-2 flex gap-2 overflow-x-auto">
                  {post.photos.map((photo, index) => (
                    <button
                      key={index}
                      onClick={() => setCurrentPhotoIndex(index)}
                      className={`h-16 w-16 flex-shrink-0 overflow-hidden rounded border-2 transition-all ${
                        index === currentPhotoIndex ? 'border-primary' : 'border-border opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={photo} alt={`Thumbnail ${index + 1}`} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {!post.isReported && (
            <div className="mb-3">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Progress to Report: {post.upvotes}/100</span>
                <span className="text-xs text-muted-foreground">
                  {100 - post.upvotes > 0 ? `${100 - post.upvotes} more needed` : 'Ready!'}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full transition-all duration-500 ${
                    post.upvotes >= 100 ? 'bg-gradient-to-r from-primary to-orange-600' : 'bg-gradient-to-r from-blue-500 to-primary'
                  }`}
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <button
              onClick={() => setShowComments(previous => !previous)}
              className={`flex items-center gap-1.5 rounded px-2 py-1 transition-colors ${
                showComments ? 'bg-primary/10 text-primary' : 'hover:bg-muted'
              }`}
            >
              <MessageSquare className="h-4 w-4" />
              <span>{comments.length > 0 ? `${comments.length} Comment${comments.length !== 1 ? 's' : ''}` : 'Comment'}</span>
            </button>
            <button className="flex items-center gap-1 rounded px-2 py-1 transition-colors hover:bg-muted">
              <Share2 className="h-4 w-4" />
              <span>Share</span>
            </button>
          </div>

          {showComments && (
            <div className="mt-4 animate-fade-in border-t border-border pt-4">
              <div className="mb-4 flex gap-2">
                <div className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-primary">
                  <span className="text-xs font-bold text-primary-foreground">
                    {currentUser?.name?.charAt(0).toUpperCase() || 'U'}
                  </span>
                </div>
                <div className="flex flex-1 gap-2">
                  <input
                    type="text"
                    value={commentText}
                    onChange={event => setCommentText(event.target.value)}
                    onKeyDown={event => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault();
                        void handleAddComment();
                      }
                    }}
                    placeholder="Add a comment..."
                    className="flex-1 rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground placeholder-muted-foreground transition-all focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                  <Button
                    onClick={() => void handleAddComment()}
                    disabled={!commentText.trim()}
                    size="sm"
                    className="rounded-xl bg-primary px-3 text-primary-foreground hover:bg-primary/90"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Post</span>
                  </Button>
                </div>
              </div>

              {comments.length === 0 ? (
                <div className="py-6 text-center">
                  <MessageSquare className="mx-auto mb-2 h-8 w-8 text-muted-foreground/40" />
                  <p className="text-sm text-muted-foreground">No comments yet. Be the first to comment!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {comments.map(comment => {
                    const commentAuthor = commentAuthors[comment.userId] || null;
                    const isCommentOwner = comment.userId === currentUserId;

                    return (
                      <div key={comment.id} className="group flex gap-2">
                        <div className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-muted">
                          <span className="text-xs font-bold text-foreground">
                            {commentAuthor?.name?.charAt(0).toUpperCase() || '?'}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="rounded-xl bg-muted px-3 py-2">
                            <div className="mb-0.5 flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-foreground">
                                {commentAuthor?.name || 'Anonymous'}
                              </span>
                              <div className="flex items-center gap-1">
                                <span className="text-xs text-muted-foreground">{formatTimeAgo(comment.createdAt)}</span>
                                {isCommentOwner && (
                                  <button
                                    onClick={() => void handleDeleteComment(comment.id)}
                                    className="rounded p-0.5 text-muted-foreground opacity-0 transition-all hover:text-red-500 group-hover:opacity-100"
                                    title="Delete comment"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                            <p className="break-words text-sm text-foreground/90">{comment.text}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
