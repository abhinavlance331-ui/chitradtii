'use client';

import { useState, useEffect } from 'react';
import { getGovernmentSubmissions, updateSubmissionStatus, GovernmentSubmission, getUserById, getCurrentUser, resolvePost } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function GovernmentDashboard() {
  const [submissions, setSubmissions] = useState<GovernmentSubmission[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'received' | 'processing' | 'resolved'>('all');
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const [authors, setAuthors] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;

    const loadDashboard = async () => {
      const [allSubmissions, user] = await Promise.all([
        getGovernmentSubmissions(),
        getCurrentUser(),
      ]);

      if (cancelled) {
        return;
      }

      setSubmissions(allSubmissions);
      setCurrentUserId(user?.id || '');

      const uniqueAuthorIds = [...new Set(allSubmissions.map(submission => submission.post.userId))];
      const authorEntries = await Promise.all(
        uniqueAuthorIds.map(async userId => {
          const author = await getUserById(userId);
          return [userId, author?.name || 'Anonymous'] as const;
        }),
      );

      if (!cancelled) {
        setAuthors(Object.fromEntries(authorEntries));
      }
    };

    void loadDashboard();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredSubmissions = statusFilter === 'all'
    ? submissions
    : submissions.filter(s => s.status === statusFilter);

  const handleStatusUpdate = async (submissionId: string, newStatus: 'received' | 'processing' | 'resolved', postId?: string) => {
    if (newStatus === 'resolved' && postId && currentUserId) {
      const result = await resolvePost(postId, currentUserId, '', '');

      if (result) {
        setSubmissions(previous =>
          previous.map(submission =>
            submission.id === submissionId
              ? { ...submission, status: 'resolved', post: result.post }
              : submission,
          ),
        );
        toast.success('✅ Issue resolved! +10 resolver points earned.');
      }

      return;
    }

    await updateSubmissionStatus(submissionId, newStatus);
    setSubmissions(previous =>
      previous.map(submission =>
        submission.id === submissionId
          ? {
              ...submission,
              status: newStatus,
              post: {
                ...submission.post,
                status: newStatus === 'processing' ? 'in-progress' : submission.post.status === 'resolved' ? 'resolved' : 'open',
              },
            }
          : submission,
      ),
    );
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      'received': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      'processing': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
      'resolved': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    };
    return colors[status] || colors['received'];
  };

  const getStatusIcon = (status: string) => {
    const icons: Record<string, string> = {
      'received': '📬',
      'processing': '⚙️',
      'resolved': '✅',
    };
    return icons[status] || '📬';
  };

  const stats = {
    total: submissions.length,
    received: submissions.filter(s => s.status === 'received').length,
    processing: submissions.filter(s => s.status === 'processing').length,
    resolved: submissions.filter(s => s.status === 'resolved').length,
  };

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <h2 className="text-4xl font-bold text-foreground mb-2">Worker Resolution Dashboard</h2>
          <p className="text-muted-foreground">
            Review reported community issues, move them through the queue, and resolve them for points.
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Submissions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground">{stats.total}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Received</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">{stats.received}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Processing</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-600">{stats.processing}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Resolved</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">{stats.resolved}</div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-foreground mb-3">Filter by Status</h3>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => setStatusFilter('all')}
              variant={statusFilter === 'all' ? 'default' : 'outline'}
              className={statusFilter === 'all' ? 'bg-blue-600 hover:bg-blue-700' : ''}
            >
              All Submissions
            </Button>
            <Button
              onClick={() => setStatusFilter('received')}
              variant={statusFilter === 'received' ? 'default' : 'outline'}
              className={statusFilter === 'received' ? 'bg-blue-600 hover:bg-blue-700' : ''}
            >
              📬 Received
            </Button>
            <Button
              onClick={() => setStatusFilter('processing')}
              variant={statusFilter === 'processing' ? 'default' : 'outline'}
              className={statusFilter === 'processing' ? 'bg-blue-600 hover:bg-blue-700' : ''}
            >
              ⚙️ Processing
            </Button>
            <Button
              onClick={() => setStatusFilter('resolved')}
              variant={statusFilter === 'resolved' ? 'default' : 'outline'}
              className={statusFilter === 'resolved' ? 'bg-blue-600 hover:bg-blue-700' : ''}
            >
              ✅ Resolved
            </Button>
          </div>
        </div>

        {/* Submissions List */}
        <div className="space-y-4">
          {filteredSubmissions.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="text-center py-12">
                <p className="text-muted-foreground text-lg mb-2">No submissions yet</p>
                <p className="text-sm text-muted-foreground">
                  Issues will appear here once they reach 100 upvotes
                </p>
              </CardContent>
            </Card>
          ) : (
            filteredSubmissions.map(submission => {
              return (
                <Card key={submission.id} className="overflow-hidden">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <CardTitle className="text-xl mb-1">{submission.post.title}</CardTitle>
                        <CardDescription>
                          Reported by {authors[submission.post.userId] || 'Anonymous'} • {new Date(submission.post.createdAt).toLocaleDateString()}
                        </CardDescription>
                      </div>
                      <div className="flex gap-2 flex-wrap justify-end">
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
                          {submission.post.category}
                        </span>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(submission.status)}`}>
                          {getStatusIcon(submission.status)} {submission.status.charAt(0).toUpperCase() + submission.status.slice(1)}
                        </span>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm font-medium text-foreground mb-2">Description:</p>
                      <p className="text-foreground whitespace-pre-wrap bg-muted/50 p-3 rounded-md">
                        {submission.post.description}
                      </p>
                    </div>

                    <div className="flex gap-4 pt-2 border-t border-border">
                      <div>
                        <span className="text-xs font-medium text-muted-foreground">Upvotes</span>
                        <p className="text-lg font-bold text-blue-600">{submission.post.upvotes}</p>
                      </div>
                      <div>
                        <span className="text-xs font-medium text-muted-foreground">Submitted</span>
                        <p className="text-sm font-medium text-foreground">{new Date(submission.submittedAt).toLocaleDateString()}</p>
                      </div>
                    </div>

                    {/* Status Update Buttons */}
                    <div className="flex gap-2 pt-2">
                      {submission.status !== 'received' && (
                        <Button
                          onClick={() => handleStatusUpdate(submission.id, 'received')}
                          variant="outline"
                          className="text-xs"
                        >
                          📬 Mark Received
                        </Button>
                      )}
                      {submission.status !== 'processing' && (
                        <Button
                          onClick={() => handleStatusUpdate(submission.id, 'processing')}
                          variant="outline"
                          className="text-xs"
                        >
                          ⚙️ Mark Processing
                        </Button>
                      )}
                      {submission.status !== 'resolved' && (
                        <Button
                          onClick={() => handleStatusUpdate(submission.id, 'resolved', submission.postId)}
                          className="bg-green-600 hover:bg-green-700 text-white text-xs"
                        >
                          ✅ Mark Resolved
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
