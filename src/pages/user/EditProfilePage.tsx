import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Camera, GraduationCap, Loader2, Save, UserX } from 'lucide-react';
import { AppShell, PageHeader } from '@/components/layout/AppShell';
import { useAuth } from '@/contexts/AuthContext';
import { updateProfile, uploadMedia } from '@/services/api';
import type { Profile } from '@/types/types';
import { UserAvatar } from '@/components/user/UserAvatar';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingBlock } from '@/components/common/Loading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,30}$/;
const BIO_LIMIT = 160;

function EditProfileForm({ profile }: { profile: Profile }) {
  const { refreshProfile } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatar_url);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAvatarPick = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file');
      return;
    }
    setUploading(true);
    try {
      const url = await uploadMedia('avatars', profile.id, file);
      await updateProfile(profile.id, { avatar_url: url });
      setAvatarUrl(url);
      await refreshProfile();
      toast.success('Profile photo updated');
    } catch (uploadError) {
      toast.error(uploadError instanceof Error ? uploadError.message : 'Could not upload the photo');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const cleanUsername = username.trim();
    if (!USERNAME_PATTERN.test(cleanUsername)) {
      setError('Username must be 3–30 characters using letters, numbers or underscores.');
      return;
    }
    if (bio.length > BIO_LIMIT) {
      setError(`Bio must be ${BIO_LIMIT} characters or fewer.`);
      return;
    }

    setSaving(true);
    try {
      await updateProfile(profile.id, {
        username: cleanUsername,
        bio: bio.trim(),
        avatar_url: avatarUrl,
      });
      await refreshProfile();
      toast.success('Profile updated');
      navigate('/profile');
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : 'Could not save your profile';
      if (/duplicate|unique|already exists/i.test(message)) {
        setError('That username is already taken. Please choose another one.');
      } else {
        setError(message);
      }
      toast.error('Could not save your profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold text-foreground">Profile photo</h2>
        <div className="mt-3 flex items-center gap-4">
          <UserAvatar src={avatarUrl} name={username} size={72} ring />
          <div className="min-w-0 flex-1">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => handleAvatarPick(event.target.files?.[0])}
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Camera className="mr-1.5 h-4 w-4" />
              )}
              {uploading ? 'Uploading' : 'Change photo'}
            </Button>
            <p className="mt-2 text-xs text-muted-foreground">JPG or PNG, square images look best.</p>
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-border bg-card p-4">
        <div className="space-y-1.5">
          <Label htmlFor="username">Username</Label>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">@</span>
            <Input
              id="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              maxLength={30}
              autoComplete="username"
              placeholder="your_username"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            3–30 characters. Letters, numbers and underscores only.
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="bio">Bio</Label>
            <span className="text-xs text-muted-foreground">
              {bio.length}/{BIO_LIMIT}
            </span>
          </div>
          <Textarea
            id="bio"
            value={bio}
            onChange={(event) => setBio(event.target.value.slice(0, BIO_LIMIT))}
            maxLength={BIO_LIMIT}
            rows={4}
            placeholder="Tell classmates about your course, interests and campus life."
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="college">College</Label>
          <div className="flex items-center gap-2 rounded-md border border-border bg-muted px-3 py-2">
            <GraduationCap className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="truncate text-sm text-muted-foreground">
              {profile.college?.name ?? 'Not linked to a college'}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Your college is set at registration and can only be changed by the platform owner.
          </p>
        </div>
      </section>

      {error ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-2 md:flex-row md:justify-end">
        <Button asChild variant="ghost">
          <Link to="/profile">Cancel</Link>
        </Button>
        <Button type="submit" disabled={saving || uploading}>
          {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}
          Save changes
        </Button>
      </div>
    </form>
  );
}

export default function EditProfilePage() {
  const { profile, loading } = useAuth();

  return (
    <AppShell>
      <PageHeader title="Edit profile" subtitle="Update how classmates see you" />
      <div className="mx-auto w-full max-w-2xl px-4 py-4">
        {loading ? (
          <LoadingBlock label="Loading your profile" />
        ) : profile ? (
          <EditProfileForm profile={profile} />
        ) : (
          <div className="rounded-xl border border-border bg-card">
            <EmptyState
              icon={UserX}
              title="Profile unavailable"
              description="Sign in again to edit your profile."
              action={
                <Button asChild size="sm">
                  <Link to="/login">Go to sign in</Link>
                </Button>
              }
            />
          </div>
        )}
      </div>
    </AppShell>
  );
}
