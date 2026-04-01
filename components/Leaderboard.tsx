'use client';

import { useState, useEffect } from 'react';
import { BADGE_DEFINITIONS, getCurrentUser, getLeaderboard, getLevelName, UserStats, User } from '@/lib/db';
import { Card, CardContent } from '@/components/ui/card';
import { Trophy, Medal, Award, Star } from 'lucide-react';

export default function Leaderboard() {
    const [leaderboard, setLeaderboard] = useState<Array<UserStats & { user: User | null }>>([]);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;

        const loadLeaderboard = async () => {
            const [leaders, currentUser] = await Promise.all([
                getLeaderboard(10),
                getCurrentUser(),
            ]);

            if (!cancelled) {
                setLeaderboard(leaders);
                setCurrentUserId(currentUser?.id || null);
            }
        };

        void loadLeaderboard();

        return () => {
            cancelled = true;
        };
    }, []);

    const getRankIcon = (rank: number) => {
        if (rank === 1) return <Trophy className="w-6 h-6 text-yellow-500" />;
        if (rank === 2) return <Medal className="w-6 h-6 text-gray-400" />;
        if (rank === 3) return <Award className="w-6 h-6 text-orange-600" />;
        return <span className="w-6 h-6 flex items-center justify-center text-muted-foreground font-bold">#{rank}</span>;
    };

    const getLevelColor = (level: number) => {
        const colors = {
            1: 'bg-gray-500/10 text-gray-600 dark:text-gray-400',
            2: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
            3: 'bg-green-500/10 text-green-600 dark:text-green-400',
            4: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
            5: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400',
        };
        return colors[level as keyof typeof colors] || colors[1];
    };

    return (
        <div className="min-h-screen bg-background py-8">
            <div className="max-w-4xl mx-auto px-4">
                {/* Header */}
                <div className="mb-8 animate-fade-in">
                    <div className="flex items-center gap-3 mb-2">
                        <Trophy className="w-10 h-10 text-primary" />
                        <h2 className="text-4xl font-bold text-foreground">Resolver Leaderboard</h2>
                    </div>
                    <p className="text-muted-foreground">
                        Top workers who resolve community issues — ranked by resolver points.
                    </p>
                </div>

                {/* Leaderboard Cards */}
                <div className="space-y-3">
                    {leaderboard.map((entry, index) => {
                        const rank = index + 1;
                        const isCurrentUser = entry.userId === currentUserId;
                        const resolverPts = entry.resolverPoints ?? 0;

                        return (
                            <Card
                                key={entry.userId}
                                className={`card-hover animate-fade-in ${isCurrentUser ? 'border-primary bg-primary/5' : ''
                                    } ${rank <= 3 ? 'border-2' : ''}`}
                                style={{ animationDelay: `${index * 50}ms` }}
                            >
                                <CardContent className="pt-6">
                                    <div className="flex items-center gap-4">
                                        {/* Rank */}
                                        <div className="flex-shrink-0">
                                            {getRankIcon(rank)}
                                        </div>

                                        {/* User Avatar */}
                                        <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                                            <span className="text-primary-foreground text-lg font-bold">
                                                #{rank}
                                            </span>
                                        </div>

                                        {/* User Info */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <h3 className="text-lg font-semibold text-foreground truncate">
                                                    {entry.user?.name || 'Anonymous Resolver'}
                                                    {isCurrentUser && (
                                                        <span className="ml-2 text-sm text-primary">(You)</span>
                                                    )}
                                                </h3>
                                            </div>

                                            <div className="flex items-center gap-2 flex-wrap mb-2">
                                                {/* Level Badge */}
                                                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getLevelColor(entry.level)}`}>
                                                    Level {entry.level} • {getLevelName(entry.level)}
                                                </span>

                                                {/* Badges */}
                                                {entry.badges.slice(0, 3).map((badgeId) => (
                                                    <span key={badgeId} className="text-lg" title={BADGE_DEFINITIONS[badgeId].name}>
                                                        {BADGE_DEFINITIONS[badgeId].icon}
                                                    </span>
                                                ))}
                                                {entry.badges.length > 3 && (
                                                    <span className="text-xs text-muted-foreground">
                                                        +{entry.badges.length - 3} more
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Resolver Points */}
                                        <div className="flex flex-col items-end gap-1 flex-shrink-0">
                                            <div className="flex items-center gap-1">
                                                <Star className="w-4 h-4 text-primary" />
                                                <span className="text-2xl font-bold text-foreground">
                                                    {resolverPts}
                                                </span>
                                            </div>
                                            <span className="text-xs text-muted-foreground">resolver pts</span>
                                        </div>
                                    </div>

                                    {/* Additional Stats */}
                                    <div className="mt-4 pt-4 border-t border-border grid grid-cols-2 gap-4 text-center">
                                        <div>
                                            <p className="text-sm font-semibold text-foreground">{entry.issuesResolved}</p>
                                            <p className="text-xs text-muted-foreground">Issues Resolved</p>
                                        </div>
                                        <div>
                                            <p className="text-sm font-semibold text-foreground">{resolverPts}</p>
                                            <p className="text-xs text-muted-foreground">Total Points</p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>

                {/* Empty State */}
                {leaderboard.length === 0 && (
                    <Card className="border-dashed">
                        <CardContent className="text-center py-12">
                            <Trophy className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                            <p className="text-muted-foreground">No resolvers yet. Start resolving issues to earn points!</p>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}
