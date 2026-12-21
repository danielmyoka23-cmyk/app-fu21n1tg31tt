import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Building2, FileText, Hash, Loader2, Search, UserRound, Users, X } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PostCard } from '@/components/feed/PostCard';
import { SponsoredCard } from '@/components/feed/SponsoredCard';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock, SkeletonCard } from '@/components/common/Loading';
import { UserAvatar } from '@/components/user/UserAvatar';
import { VerifiedBadge } from '@/components/user/VerifiedBadge';
import { FollowButton } from '@/components/user/FollowButton';
import { useAuth } from '@/contexts/AuthContext';
import { useDebounce } from '@/hooks/use-debounce';
import { supabase } from '@/db/supabase';
import {
  fetchActiveAds,
  fetchActiveColleges,
  fetchFeed,
  fetchPopularAccounts,
  searchProfiles,
} from '@/services/api';
import type { Advertisement, College, Post, Profile } from '@/types/types';
import { compactNumber, extractHashtags } from '@/lib/format';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type SearchTab = 'accounts' | 'posts' | 'hashtags' | 'institutions';

const TABS: { key: SearchTab; label: string }[] = [
  { key: 'accounts', label: 'Accounts' },
  { key: 'posts', label: 'Posts' },
  { key: 'hashtags', label: 'Hashtags' },
  { key: 'institutions', label: 'Institutions' },
];

export default function SearchPage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const [discoveryAd, setDiscoveryAd] = useState<Advertisement | null>(null);

  useEffect(() => {
    let active = true;
    fetchActiveAds('discovery')
      .then((rows) => {
        if (active) setDiscoveryAd(rows[0] ?? null);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const qParam = params.get('q') ?? '';
  const typeParam = params.get('type') ?? '';

  const [term, setTerm] = useState(qParam);
  const debounced = useDebounce(term, 250);
  const [tab, setTab] = useState<SearchTab>(
    typeParam === 'hashtag' ? 'hashtags' : typeParam === 'institution' ? 'institutions' : 'accounts',
  );

  const [accounts, setAccounts] = useState<Profile[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(true);

  const [posts, setPosts] = useState<Post[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);

  const [hashtagPosts, setHashtagPosts] = useState<Post[]>([]);
  const [hashtagLoading, setHashtagLoading] = useState(false);

  const [colleges, setColleges] = useState<College[]>([]);
  const [collegesLoading, setCollegesLoading] = useState(true);
  const [students, setStudents] = useState<Profile[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);

  const [suggestOpen, setSuggestOpen] = useState(false);
  const [suggestProfiles, setSuggestProfiles] = useState<Profile[]>([]);
  const [suggestTags, setSuggestTags] = useState<string[]>([]);

  useEffect(() => {
    setTerm(qParam);
    if (typeParam === 'hashtag') setTab('hashtags');
    else if (typeParam === 'institution') setTab('institutions');
  }, [qParam, typeParam]);

  /* ------------------------------- accounts ------------------------------- */
  useEffect(() => {
    if (tab !== 'accounts') return;
    let active = true;
    setAccountsLoading(true);
    const run = async () => {
      try {
        const rows = debounced.trim()
          ? await searchProfiles(debounced.trim(), 20)
          : await fetchPopularAccounts(8);
        if (active) setAccounts(rows);
      } catch (error) {
        if (active) toast.error(error instanceof Error ? error.message : 'Could not search accounts');
      } finally {
        if (active) setAccountsLoading(false);
      }
    };
    run();
    return () => {
      active = false;
    };
  }, [tab, debounced]);

  /* --------------------------------- posts -------------------------------- */
  useEffect(() => {
    if (tab !== 'posts') return;
    let active = true;
    setPostsLoading(true);
    fetchFeed({
      tab: 'for-you',
      viewerId: profile?.id ?? null,
      search: debounced.trim() || undefined,
      limit: 20,
    })
      .then((page) => {
        if (active) setPosts(page.items);
      })
      .catch((error) => {
        if (active) toast.error(error instanceof Error ? error.message : 'Could not search posts');
      })
      .finally(() => {
        if (active) setPostsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tab, debounced, profile?.id]);

  /* -------------------------------- hashtags ------------------------------- */
  useEffect(() => {
    if (tab !== 'hashtags') return;
    const tag = debounced.trim().replace(/^#/, '');
    if (!tag) {
      setHashtagPosts([]);
      return;
    }
    let active = true;
    setHashtagLoading(true);
    fetchFeed({ tab: 'for-you', viewerId: profile?.id ?? null, hashtag: tag, limit: 20 })
      .then((page) => {
        if (active) setHashtagPosts(page.items);
      })
      .catch((error) => {
        if (active) toast.error(error instanceof Error ? error.message : 'Could not search hashtags');
      })
      .finally(() => {
        if (active) setHashtagLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tab, debounced, profile?.id]);

  /* ------------------------------ institutions ----------------------------- */
  useEffect(() => {
    let active = true;
    setCollegesLoading(true);
    fetchActiveColleges()
      .then((rows) => {
        if (active) setColleges(rows);
      })
      .catch((error) => {
        if (active) toast.error(error instanceof Error ? error.message : 'Could not load institutions');
      })
      .finally(() => {
        if (active) setCollegesLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedCollege = useMemo(() => {
    if (typeParam !== 'institution') return null;
    const needle = qParam.trim().toLowerCase();
    if (!needle) return null;
    return (
      colleges.find(
        (college) =>
          college.name.toLowerCase() === needle || (college.short_name ?? '').toLowerCase() === needle,
      ) ?? null
    );
  }, [colleges, qParam, typeParam]);

  useEffect(() => {
    if (!selectedCollege) {
      setStudents([]);
      return;
    }
    let active = true;
    setStudentsLoading(true);
    const run = async () => {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*, college:colleges(name, short_name)')
          .eq('college_id', selectedCollege.id)
          .limit(20);
        if (!active) return;
        if (error) toast.error(error.message);
        else setStudents((data ?? []) as Profile[]);
      } finally {
        if (active) setStudentsLoading(false);
      }
    };
    run();
    return () => {
      active = false;
    };
  }, [selectedCollege?.id]);

  /* ---------------------------- live suggestions --------------------------- */
  useEffect(() => {
    const needle = debounced.trim().replace(/^#/, '');
    if (needle.length < 2) {
      setSuggestProfiles([]);
      setSuggestTags([]);
      return;
    }
    let active = true;
    Promise.all([
      searchProfiles(needle, 5).catch(() => [] as Profile[]),
      fetchFeed({ tab: 'for-you', viewerId: profile?.id ?? null, search: needle, limit: 20 }).catch(
        () => ({ items: [] as Post[], nextCursor: null }),
      ),
    ]).then(([people, page]) => {
      if (!active) return;
      setSuggestProfiles(people.slice(0, 5));
      setSuggestTags(
        extractHashtags(page.items.map((item) => item.content).join(' '))
          .filter((tag) => tag.includes(needle.toLowerCase()))
          .slice(0, 3),
      );
    });
    return () => {
      active = false;
    };
  }, [debounced, profile?.id]);

  const submitSearch = () => {
    const next = term.trim();
    setSuggestOpen(false);
    if (!next) {
      setParams({});
      return;
    }
    if (tab === 'hashtags') setParams({ q: next.replace(/^#/, ''), type: 'hashtag' });
    else if (tab === 'institutions') setParams({ q: next, type: 'institution' });
    else setParams({ q: next });
  };

  const applyHashtag = (tag: string) => {
    setTerm(`#${tag}`);
    setTab('hashtags');
    setSuggestOpen(false);
    setParams({ q: tag, type: 'hashtag' });
  };

  const filteredColleges = useMemo(() => {
    const needle = term.trim().toLowerCase();
    if (!needle) return colleges;
    return colleges.filter((college) =>
      [college.name, college.short_name ?? '', college.region ?? '']
        .join(' ')
        .toLowerCase()
        .includes(needle),
    );
  }, [colleges, term]);

  const suggestedTags = useMemo(
    () => extractHashtags(hashtagPosts.map((item) => item.content).join(' ')).slice(0, 12),
    [hashtagPosts],
  );

  const hashtagLabel = term.trim().replace(/^#/, '');

  const accountRow = (person: Profile) => (
    <div key={person.id} className="flex items-center gap-3 px-4 py-3">
      <Link to={`/u/${person.username}`} className="shrink-0">
        <UserAvatar src={person.avatar_url} name={person.username} size={44} />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <Link
            to={`/u/${person.username}`}
            className="truncate text-sm font-semibold text-foreground hover:underline"
          >
            @{person.username}
          </Link>
          <VerifiedBadge verified={person.is_verified} size={14} />
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {person.college?.name ?? 'MY CHUO'} · {compactNumber(person.followers_count)} followers
        </p>
        {person.bio ? (
          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{person.bio}</p>
        ) : null}
      </div>
      <FollowButton target={person} />
    </div>
  );

  return (
    <AppShell>
      <div className="sticky top-[calc(3.5rem_+_env(safe-area-inset-top))] z-20 border-b border-border bg-background/95 backdrop-blur md:top-0">
        <div className="mx-auto w-full max-w-2xl px-4 py-2.5">
          <div
            className="relative"
            onFocus={() => setSuggestOpen(true)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                setSuggestOpen(false);
              }
            }}
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') submitSearch();
                if (event.key === 'Escape') setSuggestOpen(false);
              }}
              placeholder="Search students, posts, hashtags or institutions"
              className="pl-9 pr-9"
              aria-label="Search MY CHUO"
            />
            {term ? (
              <button
                type="button"
                onClick={() => {
                  setTerm('');
                  setParams({});
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}

            {suggestOpen && (suggestProfiles.length > 0 || suggestTags.length > 0) ? (
              <div className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-lg border border-border bg-card shadow-lg">
                {suggestProfiles.length > 0 ? (
                  <div className="border-b border-border py-1">
                    <p className="ed-meta px-3 py-1">Students</p>
                    {suggestProfiles.map((person) => (
                      <button
                        key={person.id}
                        type="button"
                        onClick={() => {
                          setSuggestOpen(false);
                          navigate(`/u/${person.username}`);
                        }}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-muted"
                      >
                        <UserAvatar src={person.avatar_url} name={person.username} size={26} />
                        <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                          @{person.username}
                        </span>
                        <VerifiedBadge verified={person.is_verified} size={13} />
                      </button>
                    ))}
                  </div>
                ) : null}
                {suggestTags.length > 0 ? (
                  <div className="py-1">
                    <p className="ed-meta px-3 py-1">Hashtags</p>
                    {suggestTags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => applyHashtag(tag)}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-muted"
                      >
                        <Hash className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <span className="truncate text-sm text-foreground">#{tag}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          <Tabs value={tab} onValueChange={(value) => setTab(value as SearchTab)} className="mt-2">
            <TabsList className="grid w-full grid-cols-4">
              {TABS.map((item) => (
                <TabsTrigger key={item.key} value={item.key} className="px-1 text-xs">
                  {item.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </div>

      <div className="mx-auto w-full max-w-2xl px-4 py-4">
        {discoveryAd ? (
          <div className="mb-4">
            <SponsoredCard ad={discoveryAd} />
          </div>
        ) : null}
        {tab === 'accounts' ? (
          <section className="ed-card overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
              <h2 className="text-sm font-semibold text-foreground">
                {debounced.trim() ? 'Accounts' : 'Popular accounts'}
              </h2>
              <span className="ed-meta">{accounts.length} found</span>
            </div>
            {accountsLoading ? (
              <LoadingBlock label="Searching accounts" />
            ) : accounts.length === 0 ? (
              <EmptyState
                icon={UserRound}
                title="No accounts found"
                description={`No students match "${debounced.trim()}". Try a different username or college.`}
              />
            ) : (
              <div className="divide-y divide-border">{accounts.map((person) => accountRow(person))}</div>
            )}
          </section>
        ) : null}

        {tab === 'posts' ? (
          <section>
            <div className="mb-2 flex items-end justify-between gap-2">
              <h2 className="font-serif text-base font-bold text-foreground">
                {debounced.trim() ? `Posts matching "${debounced.trim()}"` : 'Latest posts'}
              </h2>
              <span className="ed-meta">{posts.length} results</span>
            </div>
            {postsLoading ? (
              <div className="space-y-3">
                {[0, 1, 2].map((item) => (
                  <SkeletonCard key={item} />
                ))}
              </div>
            ) : posts.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No posts found"
                description="Try a different keyword, or search for a hashtag instead."
              />
            ) : (
              <div className="space-y-3">
                {posts.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            )}
          </section>
        ) : null}

        {tab === 'hashtags' ? (
          <section>
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                <Hash className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-serif text-base font-bold text-foreground">
                  {hashtagLabel ? `#${hashtagLabel}` : 'Hashtags'}
                </h2>
                <p className="truncate text-xs text-muted-foreground">
                  {hashtagLabel ? `${hashtagPosts.length} posts in this conversation` : 'Search a hashtag to join a conversation'}
                </p>
              </div>
            </div>

            {suggestedTags.length > 0 ? (
              <div className="mb-3 overflow-x-auto">
                <div className="flex gap-2">
                  {suggestedTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => applyHashtag(tag)}
                      className={cn(
                        'shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                        tag === hashtagLabel.toLowerCase()
                          ? 'border-primary bg-secondary text-primary'
                          : 'border-border bg-card text-muted-foreground hover:text-foreground',
                      )}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {!hashtagLabel ? (
              <EmptyState
                icon={Hash}
                title="Find a campus conversation"
                description="Type a hashtag such as #mabumbe, #udsm or #results to see every post using it."
              />
            ) : hashtagLoading ? (
              <div className="space-y-3">
                {[0, 1, 2].map((item) => (
                  <SkeletonCard key={item} />
                ))}
              </div>
            ) : hashtagPosts.length === 0 ? (
              <EmptyState
                icon={Hash}
                title={`No posts with #${hashtagLabel}`}
                description="Be the first to start this conversation on MY CHUO."
                action={
                  <Button asChild>
                    <Link to="/create?intent=post">Create a post</Link>
                  </Button>
                }
              />
            ) : (
              <div className="space-y-3">
                {hashtagPosts.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            )}
          </section>
        ) : null}

        {tab === 'institutions' ? (
          selectedCollege ? (
            <section className="ed-card overflow-hidden">
              <div className="flex items-center gap-2 border-b border-border px-3 py-3">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setTerm('');
                    setParams({});
                  }}
                  aria-label="Back to all institutions"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-sm font-semibold text-foreground">{selectedCollege.name}</h2>
                  <p className="truncate text-xs text-muted-foreground">
                    {[selectedCollege.short_name, selectedCollege.region].filter(Boolean).join(' · ') ||
                      'Tanzania'}
                  </p>
                </div>
                <span className="ed-meta shrink-0">{students.length} students</span>
              </div>
              {studentsLoading ? (
                <LoadingBlock label="Loading students" />
              ) : students.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No students yet"
                  description="No students from this institution have joined MY CHUO yet."
                />
              ) : (
                <div className="divide-y divide-border">{students.map((person) => accountRow(person))}</div>
              )}
            </section>
          ) : (
            <section className="ed-card overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
                <h2 className="text-sm font-semibold text-foreground">Institutions</h2>
                <span className="ed-meta">{filteredColleges.length} active</span>
              </div>
              {collegesLoading ? (
                <LoadingBlock label="Loading institutions" />
              ) : filteredColleges.length === 0 ? (
                <EmptyState
                  icon={Building2}
                  title="No institutions found"
                  description="No active institution matches your search. Try the full college name or region."
                />
              ) : (
                <div className="divide-y divide-border">
                  {filteredColleges.map((college) => (
                    <div key={college.id} className="flex items-center gap-3 px-4 py-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                        <Building2 className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">{college.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {[college.short_name, college.region].filter(Boolean).join(' · ') || 'Tanzania'}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="shrink-0"
                        onClick={() => setParams({ q: college.name, type: 'institution' })}
                      >
                        View
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )
        ) : null}
      </div>
    </AppShell>
  );
}
