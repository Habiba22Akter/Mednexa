"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { apiRequest } from "@/lib/api";

interface ProfileUser {
  id: string;
  name: string;
  email: string;
  role: string;
  bio?: string;
  phoneNumber?: string;
  profileImageUrl?: string;
}

interface SessionResponse {
  authenticated: boolean;
  user: ProfileUser | null;
}

interface ProfileResponse {
  success: boolean;
  user: ProfileUser;
}

export default function ProfileForm() {
  const router = useRouter();
  const [user, setUser] = useState<ProfileUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removingImage, setRemovingImage] = useState(false);
  const [imageRevision, setImageRevision] = useState(0);

  useEffect(() => {
    let active = true;
    apiRequest<SessionResponse>("/v1/auth/me", { credentials: "include" })
      .then((response) => {
        if (!active) return;
        if (!response.authenticated || !response.user) {
          router.replace("/login?redirect=/profile");
          return;
        }
        setUser(response.user);
      })
      .catch((error: unknown) => {
        if (active) {
          toast.error(error instanceof Error ? error.message : "Could not load your profile.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [router]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setSaving(true);
    try {
      const response = await apiRequest<ProfileResponse>("/v1/auth/profile", {
        method: "PATCH",
        credentials: "include",
        body: JSON.stringify({
          name: formData.get("name"),
          phoneNumber: formData.get("phoneNumber"),
          bio: formData.get("bio"),
        }),
      });
      setUser(response.user);
      window.dispatchEvent(new CustomEvent("mednexa:profile-updated", { detail: response.user }));
      toast.success("Profile updated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update your profile.");
    } finally {
      setSaving(false);
    }
  }

  async function uploadAvatar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const file = formData.get("avatar");
    if (!(file instanceof File) || file.size === 0) {
      toast.error("Choose a profile image first.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Profile images must be smaller than 5 MB.");
      return;
    }

    setUploading(true);
    try {
      const response = await apiRequest<ProfileResponse>("/v1/auth/profile/avatar", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": file.type },
        body: file,
      });
      setUser(response.user);
      setImageRevision((revision) => revision + 1);
      window.dispatchEvent(new CustomEvent("mednexa:profile-updated", { detail: response.user }));
      form.reset();
      toast.success("Profile image updated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not upload your image.");
    } finally {
      setUploading(false);
    }
  }

  async function removeAvatar() {
    if (!user?.profileImageUrl || !window.confirm("Remove your profile image?")) return;
    setRemovingImage(true);
    try {
      const response = await apiRequest<ProfileResponse>("/v1/auth/profile/avatar", {
        method: "DELETE",
        credentials: "include",
      });
      setUser(response.user);
      setImageRevision((revision) => revision + 1);
      window.dispatchEvent(new CustomEvent("mednexa:profile-updated", { detail: response.user }));
      toast.success("Profile image removed.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not remove your profile image.");
    } finally {
      setRemovingImage(false);
    }
  }

  if (loading) {
    return <p className="rounded-2xl bg-white p-8 text-center text-slate-600">Loading profile…</p>;
  }
  if (!user) {
    return (
      <p className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-800">
        Your profile could not be loaded. Please sign in and try again.
      </p>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Profile image</h2>
        <div className="mt-5 flex items-center gap-4">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-100 text-2xl font-bold text-teal-800">
            {user.profileImageUrl ? (
              <Image key={`${user.profileImageUrl}-${imageRevision}`} src={user.profileImageUrl} alt="Your profile" fill unoptimized className="object-cover" />
            ) : (
              user.name.charAt(0).toUpperCase()
            )}
          </div>
          <p className="text-sm leading-6 text-slate-600">JPEG, PNG, or WebP up to 5 MB.</p>
        </div>
        <form onSubmit={uploadAvatar} className="mt-5 space-y-3">
          <label htmlFor="profile-avatar" className="block text-sm font-medium text-slate-700">
            Choose an image
          </label>
          <input
            id="profile-avatar"
            name="avatar"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-4 file:py-2 file:font-semibold file:text-teal-800"
          />
          <button
            type="submit"
            disabled={uploading || removingImage}
            className="rounded-lg border border-teal-700 px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-60"
          >
            {uploading ? "Uploading…" : "Upload image"}
          </button>
          {user.profileImageUrl && (
            <button
              type="button"
              onClick={() => void removeAvatar()}
              disabled={uploading || removingImage}
              className="ml-2 inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
            >
              <Trash2 aria-hidden="true" size={16} />
              {removingImage ? "Removing…" : "Remove image"}
            </button>
          )}
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Personal information</h2>
        <form onSubmit={saveProfile} className="mt-5 space-y-4">
          <div>
            <label htmlFor="profile-name" className="mb-1.5 block text-sm font-medium text-slate-700">
              Full name
            </label>
            <input
              id="profile-name"
              name="name"
              required
              maxLength={100}
              defaultValue={user.name}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            />
          </div>
          <div>
            <label htmlFor="profile-email" className="mb-1.5 block text-sm font-medium text-slate-700">
              Email address
            </label>
            <input
              id="profile-email"
              type="email"
              value={user.email}
              disabled
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-500"
            />
          </div>
          <div>
            <label htmlFor="profile-phone" className="mb-1.5 block text-sm font-medium text-slate-700">
              Phone number
            </label>
            <input
              id="profile-phone"
              name="phoneNumber"
              type="tel"
              maxLength={30}
              defaultValue={user.phoneNumber ?? ""}
              placeholder="+880 1XXX XXXXXX"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            />
          </div>
          <div>
            <label htmlFor="profile-bio" className="mb-1.5 block text-sm font-medium text-slate-700">
              Bio
            </label>
            <textarea
              id="profile-bio"
              name="bio"
              rows={4}
              maxLength={500}
              defaultValue={user.bio ?? ""}
              placeholder="A short introduction"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </form>
      </section>
    </div>
  );
}
