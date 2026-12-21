# Requirements Document

## 1. Application Overview

### 1.1 Application Name
MY CHUO

### 1.2 Application Description
MY CHUO is an integrated, mobile-first social media web platform and administrative system designed exclusively for college and university students across Tanzania. The application connects a student-facing social panel (multimedia feed with anonymous posting and full-screen image viewing, camera/video creation tools, stories, interactive direct messaging with voice notes, file attachments, notifications, discovery, profiles, and UN student competitions) with an administrative dashboard for platform governance, institution management, content moderation, competition management, broadcast announcements, advertisement management, analytics, and activity logging.

---

## 2. Target Users and Core Scenarios

### 2.1 Target Users
- **College and University Students in Tanzania**: Registered and verified students using the platform to communicate, publish public or anonymous posts, view multimedia content in full screen, participate in competitions, and interact via direct messages.
- **Platform Owner (Sole Administrator)**: The single platform administrator managing platform-wide governance, moderation, verification approvals, system settings, and platform analytics.

### 2.2 Core Scenarios
- **Anonymous Social Publishing**: Students create and publish posts with the 「Post Anonymously」 toggle enabled to express thoughts safely as 「Anonymous Student」 while backend systems maintain identity mapping for moderation and compliance.
- **Double-Tap Full-Screen Image Exploration**: Students double-tap images on feed or profile posts to launch an interactive full-screen viewer with zoom, pinch, and multi-image navigation without triggering accidental likes.
- **Interactive Direct Messaging**: Students communicate one-on-one with text, quote replies, voice notes with waveform visualization, file attachments, message selection, forwarding, and granular message deletion.
- **Social Discovery & Platform Governance**: Students engage with feeds, stories, and competitions while the Platform Owner oversees moderation queues, reports, and administrative functions.

---

## 3. Page Structure and Functional Descriptions

### 3.1 Page Hierarchy

```
MY CHUO Platform
├── Authentication & Verification
│   ├── User Registration Page
│   ├── Email Verification Page
│   ├── User Login Page
│   ├── Password Reset Request & Confirmation Pages
│   └── Owner Admin Secure Login Page
├── User Panel
│   ├── Home Feed Page
│   │   ├── Shared Post Card (Standard & Anonymous Modes, Double-Tap Full-Screen Image Trigger)
│   │   └── Full-Screen Image Viewer Modal (Zoom, Pinch, Multi-Image Swipe, Close Action)
│   ├── Search & Discovery Page
│   ├── Content Creation Suite
│   │   ├── Full-Screen Camera & Recording Studio
│   │   ├── Media Editing & Preview Page
│   │   └── Final Post Publishing Page (Caption, Media, Tags, 「Post Anonymously」 Toggle)
│   ├── UN Competition Hub
│   │   ├── Competition Home Page
│   │   ├── Competition Details & Challenge View Page
│   │   ├── Competition Entry Submission Modal / Page
│   │   ├── Competition Live Leaderboard Page
│   │   └── Competition Entry Detail & Voting View
│   ├── Stories System
│   │   ├── Story Creation Modal
│   │   └── Story Viewer Modal
│   ├── Notifications Center Page
│   ├── Messaging Page
│   │   ├── Conversation List
│   │   └── Direct Chat Thread (Selection, Granular Deletion, Forwarding, Attachments, Voice Notes, Wallpaper)
│   ├── User Profile Page (User Posts & Anonymous Post Management)
│   ├── Edit Profile Page
│   ├── Verification Request Page
│   └── User Settings & Privacy Page
└── Owner Admin Panel
    ├── Dashboard Overview Page
    ├── User Management Page
    ├── College and University Management Page
    ├── Competition Management Page
    ├── Content Moderation Page (Includes Real-Author Tracking for Anonymous Posts)
    ├── Advertisement Management Page
    ├── Verification Request Management Page
    ├── Reports and Complaints Page
    ├── Broadcast Announcements Page
    ├── Messaging Management Page
    ├── Activity Logs Page
    ├── Analytics & Reports Page
    └── Platform Settings Page
```

### 3.2 Post Publishing & Anonymous Posting

#### 3.2.1 Post Creation Configuration
- **Post Anonymously Toggle**: An optional toggle switch in the final post publishing view, set to OFF by default for every new post creation flow.
- **Anonymous Identity Presentation**:
  - Hides the author's real name, username, profile picture, and profile navigation link from public view.
  - Renders the post author identity as 「Anonymous Student」 accompanied by a neutral system avatar.
- **Standard Interaction Preservation**: Anonymous posts support all standard social interactions (likes, comments, reposts, bookmarking, and shares).
- **Permission & Moderation Parity**: Anonymous posts remain subject to standard content moderation, university/college scope checks, report thresholds, and community guidelines.
- **Author Management Access**: Only the original authenticated author can edit, archive, or delete their anonymous post via their own profile/post management interface.
- **Internal Traceability**: The backend database records the author's true user ID to enable administrative review, moderation actions, and abuse mitigation in the Owner Admin Panel, while strictly sanitizing public client payloads to prevent identity leakage.

### 3.3 Media Feed & Full-Screen Image Viewer

#### 3.3.1 Image Post Interaction
- **Single-Tap Behavior**: Retains existing single-tap behavior for post media (focus or detail view).
- **Double-Tap Image Viewer Trigger**: Double-tapping any static image on a post card immediately opens that image in a dedicated full-screen image viewer modal.
- **Like Trigger Isolation**: Double-tapping an image must not trigger a post like action.
- **Video Handling Continuity**: Double-tap behavior on video posts remains unchanged.

#### 3.3.2 Full-Screen Image Viewer Features
- **Zoom & Pan Controls**: Supports smooth double-tap zoom toggle, manual pinch-to-zoom on touchscreens, and mouse-wheel zoom on desktop browsers.
- **Multi-Image Carousel**: When a post contains multiple images, users can swipe horizontally on touch devices or click lateral navigation arrows on desktop to browse images.
- **Dismissal**: Provides an accessible close button and swipe-to-dismiss gesture.
- **Gesture Conflict Mitigation**: Gesture handlers differentiate between vertical page scrolling, single tap, double tap, and horizontal multi-image swiping to prevent accidental triggers.

### 3.4 Direct Messaging & Social Capabilities (Preserved Core)

#### 3.4.1 Direct Chat & Messaging Suite
- **Message Selection & Actions**: Long-press activation for Copy, Forward, Delete, Select More, and Cancel.
- **Individual Message Deletion**: Support for 「Delete for Me」 (sent and received messages) and 「Delete for Everyone」 (sent messages within retraction window).
- **Message Forwarding**: Forward text, media, documents, and voice notes with preview and 「Forwarded」 badge.
- **Direct File Attachments**: Category sheet for Photos, Videos, Music/Audio, and Documents (PDF, DOCX) with native file pickers and upload progress.
- **Voice Notes & Appearance**: Waveform recorder, variable playback speed (1x, 1.5x, 2x), and per-chat custom wallpapers.

#### 3.4.2 Admin Governance & Competitions
- **Owner Admin Panel**: Full oversight over users, colleges, competitions, content moderation, reports, advertisements, broadcast announcements, and audit logs.

---

## 4. Business Rules and Core Logic

### 4.1 Anonymous Posting Rules
- **Toggle Default State**: The anonymous posting toggle must reset to OFF whenever a user initiates a new post.
- **Public Payload Sanitization**: Public API endpoints delivering feed data, post details, comment threads, and search indices must omit the author's user ID, username, and profile metadata for posts marked as anonymous.
- **Administrative Access**: Admin moderation endpoints must provide the real student identity and account details for anonymous posts to ensure accountability.
- **Author Rights & Restrictions**: Authors can view and delete their anonymous posts from their private profile management section, but external viewers cannot navigate to an author profile from an anonymous post.

### 4.2 Image Viewer & Interaction Rules
- **Gesture Disambiguation**: A gesture detection window must separate single-tap actions from double-tap events to prevent conflicting executions.
- **No Like Side-Effect**: Double-tap events on image media must not dispatch like/unlike requests to the server.
- **Cross-Surface Consistency**: The double-tap full-screen image viewer and anonymous post rendering must function identically across the Home Feed, Discovery page, and Profile page.

### 4.3 Messaging & File Attachment Rules
- **Deletion Persistence**: Deleting messages updates visibility mappings without deleting unaffected messages or dropping conversation entities.
- **Forwarding Restrictions**: Forwarding checks contact blocklists and privacy constraints before delivering messages.

---

## 5. Exceptions and Boundary Cases

| Case | Trigger Condition | System Behavior |
| :--- | :--- | :--- |
| Network Failure During Anonymous Post Creation | Connectivity drops while publishing an anonymous post | Displays an error notification, retains draft content and anonymous toggle state |
| Deep Link Access to Anonymous Author | User attempts to infer or query author ID via URL manipulation | Server responds with standard anonymous post data without author identification |
| Rapid Tap on Image | User taps an image three or more times in rapid succession | Interprets the first two taps as a double-tap full-screen trigger and ignores subsequent rapid taps |
| Multi-Image Swipe at Boundary | User swipes left on the last image in a multi-image set | Constrains carousel navigation and provides elastic boundary feedback without closing the viewer |
| Double-Tap on Corrupted Image Asset | Image asset fails to load and user double-taps placeholder | Keeps the viewer closed and displays a standard media error toast |

---

## 6. Acceptance Criteria

1. **Anonymous Post Publishing**: Users can toggle 「Post Anonymously」 ON when creating a post; published posts display 「Anonymous Student」 with a neutral avatar and hide all author profile links.
2. **Public Data Protection**: Anonymous post data returned to public clients contains no identifiable author attributes or profile links.
3. **Administrative Moderation of Anonymous Content**: Platform Owner can view the real author details of anonymous posts in the Admin Moderation panel for enforcement and report handling.
4. **Author Management of Anonymous Posts**: The author can view and delete their own anonymous posts, while other users have no management options.
5. **Double-Tap Image Full-Screen Viewer**: Double-tapping an image in any feed or profile post opens the full-screen image viewer without liking the post.
6. **Viewer Navigation and Zoom**: The full-screen image viewer supports pinch-to-zoom, smooth double-tap zoom, horizontal swipe across multi-image posts, and an accessible close action on mobile and desktop.
7. **Single-Tap and Video Integrity**: Single-tap actions on images and double-tap actions on videos retain their existing behaviors without regression.
8. **Core Feature Preservation**: Messaging features (selection, granular deletion, forwarding, attachments, voice notes), competitions, and administrative functions operate without disruption.

---

## 7. Out of Scope

- Ephemeral anonymous posts with auto-expiring timers.
- Public anonymous direct messaging or anonymous chat rooms.
- Client-side image editing within the full-screen viewer modal.
- In-viewer AI image captioning or object recognition.