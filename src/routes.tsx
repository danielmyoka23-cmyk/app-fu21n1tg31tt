import type { ReactNode } from 'react';

import { AdminGate } from './components/admin/AdminGate';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import VerifyEmailPage from './pages/auth/VerifyEmailPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import OwnerLoginPage from './pages/auth/OwnerLoginPage';

import HomePage from './pages/user/HomePage';
import SearchPage from './pages/user/SearchPage';
import CreatePage from './pages/user/CreatePage';
import StoriesPage from './pages/user/StoriesPage';
import MessagesPage from './pages/user/MessagesPage';
import ChatPage from './pages/user/ChatPage';
import ProfilePage from './pages/user/ProfilePage';
import EditProfilePage from './pages/user/EditProfilePage';
import NotificationsPage from './pages/user/NotificationsPage';
import SettingsPage from './pages/user/SettingsPage';
import VerificationPage from './pages/user/VerificationPage';
import PostDetailPage from './pages/user/PostDetailPage';
import CompetitionHomePage from './pages/user/CompetitionHomePage';
import CompetitionDetailPage from './pages/user/CompetitionDetailPage';
import CompetitionLeaderboardPage from './pages/user/CompetitionLeaderboardPage';
import CompetitionEntryPage from './pages/user/CompetitionEntryPage';

import DashboardPage from './pages/admin/DashboardPage';
import UsersPage from './pages/admin/UsersPage';
import CollegesPage from './pages/admin/CollegesPage';
import ContentPage from './pages/admin/ContentPage';
import AdminVerificationPage from './pages/admin/VerificationPage';
import ReportsPage from './pages/admin/ReportsPage';
import AnnouncementsPage from './pages/admin/AnnouncementsPage';
import AdvertisementsPage from './pages/admin/AdvertisementsPage';
import MessagingPage from './pages/admin/MessagingPage';
import ActivityLogsPage from './pages/admin/ActivityLogsPage';
import AnalyticsPage from './pages/admin/AnalyticsPage';
import AdminSettingsPage from './pages/admin/SettingsPage';
import CompetitionsPage from './pages/admin/CompetitionsPage';

export interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
  public?: boolean;
}

const guarded = (element: ReactNode) => <AdminGate>{element}</AdminGate>;

export const routes: RouteConfig[] = [
  { name: 'Login', path: '/login', element: <LoginPage />, public: true },
  { name: 'Register', path: '/register', element: <RegisterPage />, public: true },
  { name: 'Verify email', path: '/verify-email', element: <VerifyEmailPage />, public: true },
  { name: 'Forgot password', path: '/forgot-password', element: <ForgotPasswordPage />, public: true },
  { name: 'Owner login', path: '/owner/login', element: <OwnerLoginPage />, public: true },

  { name: 'Home', path: '/', element: <HomePage /> },
  { name: 'Search', path: '/search', element: <SearchPage /> },
  { name: 'Create', path: '/create', element: <CreatePage /> },
  { name: 'Stories', path: '/stories', element: <StoriesPage /> },
  { name: 'Messages', path: '/messages', element: <MessagesPage /> },
  { name: 'Chat', path: '/messages/:conversationId', element: <ChatPage /> },
  { name: 'Profile', path: '/profile', element: <ProfilePage /> },
  { name: 'User profile', path: '/u/:username', element: <ProfilePage /> },
  { name: 'Edit profile', path: '/edit-profile', element: <EditProfilePage /> },
  { name: 'Notifications', path: '/notifications', element: <NotificationsPage /> },
  { name: 'Settings', path: '/settings', element: <SettingsPage /> },
  { name: 'Verification', path: '/verification', element: <VerificationPage /> },
  { name: 'Post', path: '/post/:postId', element: <PostDetailPage /> },

  { name: 'Competitions', path: '/competitions', element: <CompetitionHomePage /> },
  { name: 'Competition entry', path: '/competitions/entry/:entryId', element: <CompetitionEntryPage /> },
  { name: 'Competition leaderboard', path: '/competitions/:competitionId/leaderboard', element: <CompetitionLeaderboardPage /> },
  { name: 'Competition detail', path: '/competitions/:competitionId', element: <CompetitionDetailPage /> },

  { name: 'Admin dashboard', path: '/admin', element: guarded(<DashboardPage />) },
  { name: 'Admin users', path: '/admin/users', element: guarded(<UsersPage />) },
  { name: 'Admin institutions', path: '/admin/colleges', element: guarded(<CollegesPage />) },
  { name: 'Admin content', path: '/admin/content', element: guarded(<ContentPage />) },
  { name: 'Admin verification', path: '/admin/verification', element: guarded(<AdminVerificationPage />) },
  { name: 'Admin reports', path: '/admin/reports', element: guarded(<ReportsPage />) },
  { name: 'Admin announcements', path: '/admin/announcements', element: guarded(<AnnouncementsPage />) },
  { name: 'Admin advertisements', path: '/admin/advertisements', element: guarded(<AdvertisementsPage />) },
  { name: 'Admin competitions', path: '/admin/competitions', element: guarded(<CompetitionsPage />) },
  { name: 'Admin messaging', path: '/admin/messaging', element: guarded(<MessagingPage />) },
  { name: 'Admin analytics', path: '/admin/analytics', element: guarded(<AnalyticsPage />) },
  { name: 'Admin logs', path: '/admin/logs', element: guarded(<ActivityLogsPage />) },
  { name: 'Admin settings', path: '/admin/settings', element: guarded(<AdminSettingsPage />) },
];
