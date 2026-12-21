import { useSyncExternalStore } from 'react';
import type { Post } from '@/types/types';

/**
 * One shared interaction record per post id.
 *
 * The feed card and the full-screen viewer both read and write through this
 * store, so a like made in either surface is immediately visible in the other.
 * The post id is the only key — no surface ever owns a private copy.
 */
export interface PostInteraction {
  liked: boolean;
  likeCount: number;
  saved: boolean;
}

const EMPTY: PostInteraction = { liked: false, likeCount: 0, saved: false };

const store = new Map<string, PostInteraction>();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

export function subscribePostInteractions(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Seed from server data the first time a post is seen, then keep the local value. */
function seed(post: Post): PostInteraction {
  const existing = store.get(post.id);
  if (existing) return existing;
  const next: PostInteraction = {
    liked: Boolean(post.liked),
    likeCount: post.like_count ?? 0,
    saved: Boolean(post.saved),
  };
  store.set(post.id, next);
  return next;
}

export function readPostInteraction(post: Post): PostInteraction {
  return seed(post);
}

export function writePostInteraction(
  postId: string,
  patch: Partial<PostInteraction>,
): PostInteraction {
  const current = store.get(postId) ?? EMPTY;
  const next = { ...current, ...patch };
  store.set(postId, next);
  emit();
  return next;
}

export function usePostInteraction(post?: Post): PostInteraction {
  return useSyncExternalStore(
    subscribePostInteractions,
    () => (post ? readPostInteraction(post) : EMPTY),
    () => (post ? readPostInteraction(post) : EMPTY),
  );
}
