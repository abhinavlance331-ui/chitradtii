'use client';

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { getFirestoreDb, isFirebaseConfigured } from '@/lib/firebase';
import { waitForFirebaseUser } from '@/lib/firebase-auth';

export const WORKER_ACCESS_CODE = '7979';
export const ADMIN_CODE = WORKER_ACCESS_CODE;

export type UserRole = 'user' | 'worker';
export type AuthMode = 'signin' | 'signup';
export type Category = 'Infrastructure' | 'Education' | 'Electricity' | 'Water' | 'Roads' | 'Healthcare' | 'Other';
export type BadgeType =
  | 'pothole-patrol'
  | 'cleanliness-captain'
  | 'safety-scout'
  | 'water-warrior'
  | 'power-champion'
  | 'health-hero'
  | 'community-leader'
  | 'rising-star'
  | 'veteran-reporter';

export interface User {
  id: string;
  email: string;
  password?: string;
  name: string;
  role: UserRole;
  createdAt: string;
  googleId?: string;
  avatarUrl?: string;
}

export interface GoogleAuthProfile {
  email: string;
  name: string;
  googleId: string;
  avatarUrl?: string;
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  text: string;
  createdAt: string;
}

export interface Post {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: Category;
  location?: string;
  photos: string[];
  upvotes: number;
  userUpvotes: string[];
  comments: Comment[];
  createdAt: string;
  submittedToGov: boolean;
  submittedToGovAt?: string;
  isReported: boolean;
  reportedAt?: string;
  status: 'open' | 'in-progress' | 'resolved';
  resolvedAt?: string;
  resolvedBy?: string;
  resolutionPhoto?: string;
  resolutionNotes?: string;
}

export interface GovernmentSubmission {
  id: string;
  postId: string;
  post: Post;
  submittedAt: string;
  status: 'received' | 'processing' | 'resolved';
}

export interface Badge {
  id: BadgeType;
  name: string;
  description: string;
  icon: string;
  category: Category | 'General';
  requirement: string;
  earnedAt?: string;
}

export interface UserStats {
  userId: string;
  points: number;
  level: number;
  badges: BadgeType[];
  postsCreated: number;
  upvotesReceived: number;
  issuesResolved: number;
  lastLoginDate: string;
  resolverPoints: number;
}

export interface Token {
  id: string;
  userId: string;
  postId: string;
  postTitle: string;
  category: string;
  issuedAt: string;
  status: 'active' | 'redeemed';
}

const CURRENT_USER_KEY = 'local_issues_current_user';
const COLLECTIONS = {
  users: 'users',
  posts: 'posts',
  submissions: 'governmentSubmissions',
  userStats: 'userStats',
  tokens: 'tokens',
} as const;

export const BADGE_DEFINITIONS: Record<BadgeType, Omit<Badge, 'earnedAt'>> = {
  'pothole-patrol': {
    id: 'pothole-patrol',
    name: 'Pothole Patrol',
    description: 'Report 5 road or infrastructure issues',
    icon: 'RD',
    category: 'Roads',
    requirement: 'Report 5 road/infrastructure issues',
  },
  'cleanliness-captain': {
    id: 'cleanliness-captain',
    name: 'Cleanliness Captain',
    description: 'Champion of community cleanliness',
    icon: 'CL',
    category: 'Other',
    requirement: 'Report 5 cleanliness/sanitation issues',
  },
  'safety-scout': {
    id: 'safety-scout',
    name: 'Safety Scout',
    description: 'Vigilant guardian of community safety',
    icon: 'SF',
    category: 'Other',
    requirement: 'Report 5 safety/security issues',
  },
  'water-warrior': {
    id: 'water-warrior',
    name: 'Water Warrior',
    description: 'Defender of water resources',
    icon: 'WT',
    category: 'Water',
    requirement: 'Report 5 water-related issues',
  },
  'power-champion': {
    id: 'power-champion',
    name: 'Power Champion',
    description: 'Electricity issue expert',
    icon: 'PW',
    category: 'Electricity',
    requirement: 'Report 5 electricity issues',
  },
  'health-hero': {
    id: 'health-hero',
    name: 'Health Hero',
    description: 'Healthcare advocate',
    icon: 'HL',
    category: 'Healthcare',
    requirement: 'Report 5 healthcare issues',
  },
  'community-leader': {
    id: 'community-leader',
    name: 'Community Leader',
    description: 'Top contributor with 1000+ points',
    icon: 'LD',
    category: 'General',
    requirement: 'Earn 1000+ points',
  },
  'rising-star': {
    id: 'rising-star',
    name: 'Rising Star',
    description: 'Get 3 posts to 100+ upvotes',
    icon: 'RS',
    category: 'General',
    requirement: 'Get 3 posts to 100+ upvotes',
  },
  'veteran-reporter': {
    id: 'veteran-reporter',
    name: 'Veteran Reporter',
    description: 'Long-term community contributor',
    icon: 'VR',
    category: 'General',
    requirement: 'Active for 30+ days with 20+ posts',
  },
};

function getDb() {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase is not configured yet.');
  }

  return getFirestoreDb();
}

function usersCollection() {
  return collection(getDb(), COLLECTIONS.users);
}

function postsCollection() {
  return collection(getDb(), COLLECTIONS.posts);
}

function submissionsCollection() {
  return collection(getDb(), COLLECTIONS.submissions);
}

function userStatsCollection() {
  return collection(getDb(), COLLECTIONS.userStats);
}

function tokensCollection() {
  return collection(getDb(), COLLECTIONS.tokens);
}

function isBrowser() {
  return typeof window !== 'undefined';
}

function getNowIso() {
  return new Date().toISOString();
}

function generateId(prefix: string) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Math.random().toString(36).slice(2, 11)}`;
}

function sortByDateDesc<T>(items: T[], pickDate: (item: T) => string | undefined) {
  return [...items].sort((a, b) => {
    const first = new Date(pickDate(a) || 0).getTime();
    const second = new Date(pickDate(b) || 0).getTime();
    return second - first;
  });
}

function normalizeRole(role: unknown): UserRole {
  return role === 'worker' ? 'worker' : 'user';
}

function normalizeComment(postId: string, comment: Partial<Comment>): Comment {
  return {
    id: comment.id || generateId('comment'),
    postId,
    userId: comment.userId || '',
    text: comment.text || '',
    createdAt: comment.createdAt || getNowIso(),
  };
}

function normalizeUser(id: string, data: Partial<User>): User {
  return {
    id,
    email: (data.email || '').trim().toLowerCase(),
    name: (data.name || '').trim() || 'Anonymous',
    role: normalizeRole(data.role),
    createdAt: data.createdAt || getNowIso(),
    ...(data.password ? { password: data.password } : {}),
    ...(data.googleId ? { googleId: data.googleId } : {}),
    ...(data.avatarUrl ? { avatarUrl: data.avatarUrl } : {}),
  };
}

function normalizePost(id: string, data: Partial<Post>): Post {
  const status = data.status === 'in-progress' || data.status === 'resolved' ? data.status : 'open';

  return {
    id,
    userId: data.userId || '',
    title: data.title || '',
    description: data.description || '',
    category: (data.category as Category) || 'Other',
    ...(data.location ? { location: data.location } : {}),
    photos: Array.isArray(data.photos) ? data.photos.filter(Boolean) : [],
    upvotes: typeof data.upvotes === 'number' ? data.upvotes : 0,
    userUpvotes: Array.isArray(data.userUpvotes) ? data.userUpvotes.filter(Boolean) : [],
    comments: Array.isArray(data.comments)
      ? data.comments.map(comment => normalizeComment(id, comment))
      : [],
    createdAt: data.createdAt || getNowIso(),
    submittedToGov: Boolean(data.submittedToGov),
    ...(data.submittedToGovAt ? { submittedToGovAt: data.submittedToGovAt } : {}),
    isReported: Boolean(data.isReported),
    ...(data.reportedAt ? { reportedAt: data.reportedAt } : {}),
    status,
    ...(data.resolvedAt ? { resolvedAt: data.resolvedAt } : {}),
    ...(data.resolvedBy ? { resolvedBy: data.resolvedBy } : {}),
    ...(data.resolutionPhoto ? { resolutionPhoto: data.resolutionPhoto } : {}),
    ...(data.resolutionNotes ? { resolutionNotes: data.resolutionNotes } : {}),
  };
}

function normalizeSubmission(id: string, data: Partial<GovernmentSubmission>): GovernmentSubmission {
  return {
    id,
    postId: data.postId || data.post?.id || '',
    post: normalizePost(data.post?.id || data.postId || generateId('post'), data.post || {}),
    submittedAt: data.submittedAt || getNowIso(),
    status: data.status === 'processing' || data.status === 'resolved' ? data.status : 'received',
  };
}

function normalizeUserStats(userId: string, data: Partial<UserStats>): UserStats {
  const points = typeof data.points === 'number' ? data.points : 0;

  return {
    userId,
    points,
    level: calculateLevel(points),
    badges: Array.isArray(data.badges) ? data.badges.filter(Boolean) as BadgeType[] : [],
    postsCreated: typeof data.postsCreated === 'number' ? data.postsCreated : 0,
    upvotesReceived: typeof data.upvotesReceived === 'number' ? data.upvotesReceived : 0,
    issuesResolved: typeof data.issuesResolved === 'number' ? data.issuesResolved : 0,
    lastLoginDate: data.lastLoginDate || getNowIso(),
    resolverPoints: typeof data.resolverPoints === 'number' ? data.resolverPoints : 0,
  };
}

function normalizeToken(id: string, data: Partial<Token>): Token {
  return {
    id,
    userId: data.userId || '',
    postId: data.postId || '',
    postTitle: data.postTitle || '',
    category: data.category || 'Other',
    issuedAt: data.issuedAt || getNowIso(),
    status: data.status === 'redeemed' ? 'redeemed' : 'active',
  };
}

function saveCurrentUser(user: User | null) {
  if (!isBrowser()) {
    return;
  }

  if (!user) {
    localStorage.removeItem(CURRENT_USER_KEY);
    return;
  }

  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
}

function readCurrentUserCache(): User | null {
  if (!isBrowser()) {
    return null;
  }

  const raw = localStorage.getItem(CURRENT_USER_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<User>;
    return normalizeUser(parsed.id || '', parsed);
  } catch {
    localStorage.removeItem(CURRENT_USER_KEY);
    return null;
  }
}

async function persistUser(user: User) {
  await setDoc(doc(usersCollection(), user.id), user);
}

async function persistPost(post: Post) {
  await setDoc(doc(postsCollection(), post.id), post);
}

async function persistSubmission(submission: GovernmentSubmission) {
  await setDoc(doc(submissionsCollection(), submission.id), submission);
}

async function persistUserStats(stats: UserStats) {
  const normalized = normalizeUserStats(stats.userId, stats);
  await setDoc(doc(userStatsCollection(), normalized.userId), normalized);
}

async function persistToken(token: Token) {
  await setDoc(doc(tokensCollection(), token.id), token);
}

async function ensureUserStats(userId: string) {
  const existing = await getUserStats(userId);
  return existing;
}

async function getUserByEmail(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const snapshot = await getDocs(query(usersCollection(), where('email', '==', normalizedEmail), limit(1)));

  if (snapshot.empty) {
    return null;
  }

  const match = snapshot.docs[0];
  return normalizeUser(match.id, match.data() as Partial<User>);
}

async function getSubmissionByPostId(postId: string) {
  const snapshot = await getDocs(query(submissionsCollection(), where('postId', '==', postId), limit(1)));

  if (snapshot.empty) {
    return null;
  }

  const match = snapshot.docs[0];
  return normalizeSubmission(match.id, match.data() as Partial<GovernmentSubmission>);
}

async function upsertSubmissionForPost(post: Post, fallbackStatus: GovernmentSubmission['status'] = 'received') {
  const existing = await getSubmissionByPostId(post.id);
  const submission: GovernmentSubmission = {
    id: existing?.id || generateId('submission'),
    postId: post.id,
    post,
    submittedAt: existing?.submittedAt || post.reportedAt || getNowIso(),
    status: existing?.status || fallbackStatus,
  };

  await persistSubmission(submission);
  return submission;
}

async function deleteSubmissionByPostId(postId: string) {
  const existing = await getSubmissionByPostId(postId);

  if (existing) {
    await deleteDoc(doc(submissionsCollection(), existing.id));
  }
}

async function issueToken(userId: string, postId: string, postTitle: string, category: string) {
  const token: Token = {
    id: `TKN-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    userId,
    postId,
    postTitle,
    category,
    issuedAt: getNowIso(),
    status: 'active',
  };

  await persistToken(token);
  return token;
}

export async function initializeDB() {
  return;
}

export async function authenticateWithGoogle(
  profile: GoogleAuthProfile,
  role: UserRole,
  mode: AuthMode,
  workerCode?: string,
): Promise<User> {
  if (role === 'worker' && mode === 'signup' && workerCode !== WORKER_ACCESS_CODE) {
    throw new Error('Invalid worker access code');
  }

  const normalizedEmail = profile.email.trim().toLowerCase();
  const normalizedName = profile.name.trim() || normalizedEmail.split('@')[0];
  const existingById = await getUserById(profile.googleId);
  const existingByEmail = existingById ? null : await getUserByEmail(normalizedEmail);
  const existingUser = existingById || existingByEmail;

  if (!existingUser) {
    if (mode === 'signin') {
      throw new Error('No account found for this Google profile. Please sign up first.');
    }

    const newUser: User = {
      id: profile.googleId,
      email: normalizedEmail,
      name: normalizedName,
      role,
      createdAt: getNowIso(),
      googleId: profile.googleId,
      ...(profile.avatarUrl ? { avatarUrl: profile.avatarUrl } : {}),
    };

    await persistUser(newUser);
    await persistUserStats(normalizeUserStats(newUser.id, { userId: newUser.id }));
    saveCurrentUser(newUser);
    return newUser;
  }

  if (existingUser.role !== role) {
    if (role === 'worker') {
      throw new Error('This Google account is not registered for the worker section.');
    }

    throw new Error('This Google account belongs to a worker account. Use the worker sign-in section.');
  }

  if (mode === 'signup') {
    throw new Error('Account already exists. Please sign in instead.');
  }

  const updatedUser: User = normalizeUser(existingUser.id, {
    ...existingUser,
    email: normalizedEmail,
    name: existingUser.name || normalizedName,
    googleId: profile.googleId,
    avatarUrl: profile.avatarUrl || existingUser.avatarUrl,
  });

  await persistUser(updatedUser);

  const currentStats = await ensureUserStats(updatedUser.id);
  await persistUserStats({
    ...currentStats,
    lastLoginDate: getNowIso(),
  });

  saveCurrentUser(updatedUser);
  return updatedUser;
}

function simpleHash(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    const char = input.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return 'h_' + Math.abs(hash).toString(36);
}

export async function authenticateWithEmail(
  email: string,
  password: string,
  name: string,
  role: UserRole,
  mode: AuthMode,
  workerCode?: string,
): Promise<User> {
  if (role !== 'worker') {
    throw new Error('Email/password login is only available for workers. Citizens must use Google sign-in.');
  }

  const trimmedCode = (workerCode || '').trim();
  if (trimmedCode !== WORKER_ACCESS_CODE) {
    throw new Error(`Invalid worker pin code. Please enter the correct 4-digit pin to continue.`);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const trimmedName = name.trim();

  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }

  if (!password || password.length < 4) {
    throw new Error('Password must be at least 4 characters.');
  }

  const existingUser = await getUserByEmail(normalizedEmail);
  const hashedPassword = simpleHash(password);

  if (mode === 'signup') {
    if (existingUser) {
      throw new Error('An account with this email already exists. Please sign in instead.');
    }

    if (!trimmedName) {
      throw new Error('Please enter your name.');
    }

    const newUser: User = {
      id: generateId('worker'),
      email: normalizedEmail,
      password: hashedPassword,
      name: trimmedName,
      role: 'worker',
      createdAt: getNowIso(),
    };

    await persistUser(newUser);
    await persistUserStats(normalizeUserStats(newUser.id, { userId: newUser.id }));
    saveCurrentUser(newUser);
    return newUser;
  }

  // Sign in mode
  if (!existingUser) {
    throw new Error('No account found with this email. Please sign up first.');
  }

  if (existingUser.role !== 'worker') {
    throw new Error('This email belongs to a citizen account. Workers must sign up with a new email.');
  }

  if (existingUser.password !== hashedPassword) {
    throw new Error('Incorrect password. Please try again.');
  }

  const currentStats = await ensureUserStats(existingUser.id);
  await persistUserStats({
    ...currentStats,
    lastLoginDate: getNowIso(),
  });

  saveCurrentUser(existingUser);
  return existingUser;
}

export async function getCurrentUser(): Promise<User | null> {
  // First check localStorage cache — email/password workers won't have a Firebase auth session
  const cachedUser = readCurrentUserCache();

  if (cachedUser && !cachedUser.googleId) {
    // This is an email/password worker — verify they still exist in Firestore
    if (!isFirebaseConfigured()) {
      return cachedUser;
    }

    const dbUser = await getUserById(cachedUser.id);
    if (dbUser) {
      saveCurrentUser(dbUser);
      return dbUser;
    }

    saveCurrentUser(null);
    return null;
  }

  if (!isFirebaseConfigured()) {
    return cachedUser;
  }

  const firebaseUser = await waitForFirebaseUser();
  if (!firebaseUser?.email) {
    // No Firebase session — fall back to cached user if any
    if (cachedUser) {
      return cachedUser;
    }
    saveCurrentUser(null);
    return null;
  }

  const byId = await getUserById(firebaseUser.uid);
  const byEmail = byId ? null : await getUserByEmail(firebaseUser.email);
  const user = byId || byEmail;

  if (!user) {
    saveCurrentUser(null);
    return null;
  }

  const updatedUser = normalizeUser(user.id, {
    ...user,
    googleId: firebaseUser.uid,
    avatarUrl: firebaseUser.photoURL || user.avatarUrl,
  });

  await persistUser(updatedUser);
  saveCurrentUser(updatedUser);
  return updatedUser;
}

export function logoutUser() {
  saveCurrentUser(null);
}

export async function getUserById(id: string): Promise<User | null> {
  if (!id) {
    return null;
  }

  const snapshot = await getDoc(doc(usersCollection(), id));
  if (!snapshot.exists()) {
    return null;
  }

  return normalizeUser(snapshot.id, snapshot.data() as Partial<User>);
}

export async function getPosts(): Promise<Post[]> {
  const snapshot = await getDocs(query(postsCollection(), orderBy('createdAt', 'desc')));
  return snapshot.docs.map(entry => normalizePost(entry.id, entry.data() as Partial<Post>));
}

export async function getPostById(id: string): Promise<Post | null> {
  if (!id) {
    return null;
  }

  const snapshot = await getDoc(doc(postsCollection(), id));
  if (!snapshot.exists()) {
    return null;
  }

  return normalizePost(snapshot.id, snapshot.data() as Partial<Post>);
}

export async function getRegularPosts() {
  const posts = await getPosts();
  return posts.filter(post => !post.isReported);
}

export async function getReportedPosts() {
  const posts = await getPosts();
  return posts.filter(post => post.isReported);
}

export async function getResolvedPosts() {
  const posts = await getPosts();
  return posts.filter(post => post.status === 'resolved');
}

export async function createPost(
  userId: string,
  title: string,
  description: string,
  category: Category,
  location?: string,
  photos: string[] = [],
): Promise<{ post: Post; token: Token }> {
  const now = getNowIso();
  const post: Post = {
    id: generateId('post'),
    userId,
    title: title.trim(),
    description: description.trim(),
    category,
    ...(location?.trim() ? { location: location.trim() } : {}),
    photos,
    upvotes: 0,
    userUpvotes: [],
    comments: [],
    createdAt: now,
    submittedToGov: false,
    isReported: false,
    status: 'open',
  };

  await persistPost(post);

  const stats = await ensureUserStats(userId);
  const pointsToAward = stats.postsCreated === 0 ? 35 : 10;

  await persistUserStats({
    ...stats,
    points: stats.points + pointsToAward,
    postsCreated: stats.postsCreated + 1,
  });

  const token = await issueToken(userId, post.id, post.title, post.category);
  return { post, token };
}

export async function upvotePost(postId: string, userId: string): Promise<Post> {
  const post = await getPostById(postId);

  if (!post) {
    throw new Error('Post not found');
  }

  const hasUpvoted = post.userUpvotes.includes(userId);

  if (hasUpvoted) {
    post.userUpvotes = post.userUpvotes.filter(id => id !== userId);
    post.upvotes = Math.max(0, post.upvotes - 1);

    if (post.isReported && post.upvotes < 100 && post.status !== 'resolved') {
      post.isReported = false;
      delete post.reportedAt;
      post.submittedToGov = false;
      delete post.submittedToGovAt;
      await deleteSubmissionByPostId(post.id);
    }
  } else {
    post.userUpvotes = [...post.userUpvotes, userId];
    post.upvotes += 1;

    const authorStats = await ensureUserStats(post.userId);
    await persistUserStats({
      ...authorStats,
      points: authorStats.points + 2,
      upvotesReceived: authorStats.upvotesReceived + 1,
    });

    if (post.upvotes >= 100 && !post.isReported) {
      const reportedAt = getNowIso();
      post.isReported = true;
      post.reportedAt = reportedAt;
      post.submittedToGov = true;
      post.submittedToGovAt = reportedAt;

      const updatedStats = await ensureUserStats(post.userId);
      await persistUserStats({
        ...updatedStats,
        points: updatedStats.points + 50,
      });
    }
  }

  await persistPost(post);

  if (post.isReported) {
    await upsertSubmissionForPost(post);
  }

  return post;
}

export async function submitPostToGovernment(post: Post) {
  const existingPost = await getPostById(post.id);
  const now = getNowIso();
  const updatedPost = normalizePost(post.id, {
    ...(existingPost || post),
    submittedToGov: true,
    submittedToGovAt: existingPost?.submittedToGovAt || post.submittedToGovAt || now,
    isReported: true,
    reportedAt: existingPost?.reportedAt || post.reportedAt || now,
  });

  await persistPost(updatedPost);
  await upsertSubmissionForPost(updatedPost);
}

export async function getGovernmentSubmissions(): Promise<GovernmentSubmission[]> {
  const snapshot = await getDocs(query(submissionsCollection(), orderBy('submittedAt', 'desc')));
  return snapshot.docs.map(entry => normalizeSubmission(entry.id, entry.data() as Partial<GovernmentSubmission>));
}

export async function updateSubmissionStatus(
  submissionId: string,
  status: 'received' | 'processing' | 'resolved',
) {
  const submissionSnapshot = await getDoc(doc(submissionsCollection(), submissionId));
  if (!submissionSnapshot.exists()) {
    return;
  }

  const submission = normalizeSubmission(submissionSnapshot.id, submissionSnapshot.data() as Partial<GovernmentSubmission>);
  let updatedPost = submission.post;

  if (status === 'processing' && updatedPost.status !== 'resolved') {
    updatedPost = { ...updatedPost, status: 'in-progress' };
    await persistPost(updatedPost);
  }

  if (status === 'received' && updatedPost.status === 'in-progress') {
    updatedPost = { ...updatedPost, status: 'open' };
    await persistPost(updatedPost);
  }

  await persistSubmission({
    ...submission,
    status,
    post: updatedPost,
  });
}

export async function addComment(postId: string, userId: string, text: string): Promise<Comment> {
  const post = await getPostById(postId);
  if (!post) {
    throw new Error('Post not found');
  }

  const comment: Comment = {
    id: generateId('comment'),
    postId,
    userId,
    text: text.trim(),
    createdAt: getNowIso(),
  };

  post.comments = [...post.comments, comment];
  await persistPost(post);

  if (post.isReported) {
    await upsertSubmissionForPost(post);
  }

  return comment;
}

export async function deleteComment(postId: string, commentId: string, userId: string) {
  const post = await getPostById(postId);
  if (!post) {
    return;
  }

  const targetComment = post.comments.find(comment => comment.id === commentId);
  if (!targetComment || targetComment.userId !== userId) {
    return;
  }

  post.comments = post.comments.filter(comment => comment.id !== commentId);
  await persistPost(post);

  if (post.isReported) {
    await upsertSubmissionForPost(post);
  }
}

export async function deletePost(postId: string, userId: string): Promise<boolean> {
  const post = await getPostById(postId);
  if (!post || post.userId !== userId) {
    return false;
  }

  await deleteDoc(doc(postsCollection(), postId));

  const tokenMatches = await getDocs(query(tokensCollection(), where('postId', '==', postId)));
  await Promise.all(tokenMatches.docs.map(match => deleteDoc(doc(tokensCollection(), match.id))));

  await deleteSubmissionByPostId(postId);
  return true;
}

export async function getUserStats(userId: string): Promise<UserStats> {
  const snapshot = await getDoc(doc(userStatsCollection(), userId));

  if (!snapshot.exists()) {
    const stats = normalizeUserStats(userId, { userId });
    await persistUserStats(stats);
    return stats;
  }

  return normalizeUserStats(snapshot.id, snapshot.data() as Partial<UserStats>);
}

export async function updateUserStats(userId: string, updates: Partial<UserStats>): Promise<UserStats> {
  const current = await getUserStats(userId);
  const next = normalizeUserStats(userId, {
    ...current,
    ...updates,
  });

  await persistUserStats(next);
  return next;
}

export function calculateLevel(points: number): number {
  if (points >= 1000) return 5;
  if (points >= 500) return 4;
  if (points >= 250) return 3;
  if (points >= 100) return 2;
  return 1;
}

export function getLevelName(level: number): string {
  const levels: Record<number, string> = {
    1: 'Newcomer',
    2: 'Active Citizen',
    3: 'Community Helper',
    4: 'Local Champion',
    5: 'Community Leader',
  };

  return levels[level] || 'Newcomer';
}

export async function getLeaderboard(limitCount: number = 10): Promise<Array<UserStats & { user: User | null }>> {
  const [statsSnapshot, workersSnapshot] = await Promise.all([
    getDocs(userStatsCollection()),
    getDocs(query(usersCollection(), where('role', '==', 'worker'))),
  ]);

  const workers = new Map(
    workersSnapshot.docs.map(entry => {
      const user = normalizeUser(entry.id, entry.data() as Partial<User>);
      return [user.id, user] as const;
    }),
  );

  const entries = statsSnapshot.docs
    .map(entry => normalizeUserStats(entry.id, entry.data() as Partial<UserStats>))
    .filter(stats => workers.has(stats.userId))
    .map(stats => ({
      ...stats,
      user: workers.get(stats.userId) || null,
    }))
    .sort((first, second) => (second.resolverPoints ?? 0) - (first.resolverPoints ?? 0))
    .slice(0, limitCount);

  return entries;
}

export async function getUserTokens(userId: string): Promise<Token[]> {
  const snapshot = await getDocs(query(tokensCollection(), where('userId', '==', userId)));
  const tokens = snapshot.docs.map(entry => normalizeToken(entry.id, entry.data() as Partial<Token>));
  return sortByDateDesc(tokens, token => token.issuedAt);
}

export async function getTokenById(tokenId: string): Promise<Token | null> {
  if (!tokenId) {
    return null;
  }

  const snapshot = await getDoc(doc(tokensCollection(), tokenId));
  if (!snapshot.exists()) {
    return null;
  }

  return normalizeToken(snapshot.id, snapshot.data() as Partial<Token>);
}

export async function resolvePost(
  postId: string,
  resolvedBy: string,
  resolutionPhoto: string,
  resolutionNotes?: string,
): Promise<{ post: Post; tokenEarned?: Token } | null> {
  const post = await getPostById(postId);
  if (!post) {
    return null;
  }

  const resolvedPost: Post = {
    ...post,
    status: 'resolved',
    isReported: true,
    submittedToGov: true,
    resolvedAt: getNowIso(),
    resolvedBy,
    ...(resolutionPhoto ? { resolutionPhoto } : {}),
    ...(resolutionNotes?.trim() ? { resolutionNotes: resolutionNotes.trim() } : {}),
  };

  await persistPost(resolvedPost);

  const existingSubmission = await getSubmissionByPostId(postId);
  await persistSubmission({
    id: existingSubmission?.id || generateId('submission'),
    postId,
    post: resolvedPost,
    submittedAt: existingSubmission?.submittedAt || resolvedPost.submittedToGovAt || resolvedPost.reportedAt || getNowIso(),
    status: 'resolved',
  });

  const resolverStats = await ensureUserStats(resolvedBy);
  const previousResolverPoints = resolverStats.resolverPoints ?? 0;
  const nextResolverPoints = previousResolverPoints + 10;

  await persistUserStats({
    ...resolverStats,
    resolverPoints: nextResolverPoints,
    issuesResolved: (resolverStats.issuesResolved ?? 0) + 1,
  });

  let tokenEarned: Token | undefined;
  const previousMilestone = Math.floor(previousResolverPoints / 100);
  const nextMilestone = Math.floor(nextResolverPoints / 100);

  if (nextMilestone > previousMilestone) {
    tokenEarned = await issueToken(resolvedBy, resolvedPost.id, resolvedPost.title, resolvedPost.category);
  }

  return { post: resolvedPost, ...(tokenEarned ? { tokenEarned } : {}) };
}
