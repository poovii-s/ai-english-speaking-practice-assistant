"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Lock, UserCog } from "lucide-react";
import { Alert, Button, Card } from "@/components/ui/Primitives";

const GOAL_OPTIONS = [
  "Improve speaking fluency",
  "Prepare for job interviews",
  "Reduce grammar mistakes",
  "Expand professional vocabulary",
  "Build daily speaking confidence",
];

export default function ProfileSettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPw, setChangingPw] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [hasPassword, setHasPassword] = useState(true);
  const [proficiencyLevel, setProficiencyLevel] = useState<"beginner" | "intermediate" | "advanced">("beginner");
  const [preferredDifficulty, setPreferredDifficulty] = useState<"beginner" | "intermediate" | "advanced">("beginner");
  const [dailyTarget, setDailyTarget] = useState(15);
  const [learningGoals, setLearningGoals] = useState<string[]>([]);
  const [nativeLanguage, setNativeLanguage] = useState("");
  const [bio, setBio] = useState("");
  const [settings, setSettings] = useState({
    voiceAutoSubmit: false,
    preferredSpeechRate: 1.0,
    showGrammarExplanations: true,
    emailReminders: false,
  });

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/profile")
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || "Failed to load profile");
        return json.profile;
      })
      .then((p) => {
        setName(p.name);
        setEmail(p.email);
        setHasPassword(p.hasPassword);
        setProficiencyLevel(p.proficiencyLevel);
        setPreferredDifficulty(p.preferredDifficulty);
        setDailyTarget(p.dailyPracticeTargetMinutes);
        setLearningGoals(p.learningGoals || []);
        setNativeLanguage(p.nativeLanguage || "");
        setBio(p.bio || "");
        setSettings(p.settings);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  function toggleGoal(goal: string) {
    setLearningGoals((prev) =>
      prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]
    );
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          proficiencyLevel,
          preferredDifficulty,
          dailyPracticeTargetMinutes: Number(dailyTarget),
          learningGoals,
          nativeLanguage,
          bio,
          settings,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not save profile.");
        return;
      }
      setStatusMsg(json.message);
      router.refresh();
    } catch {
      setError("Network error while saving profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);
    setError(null);
    setChangingPw(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not update password.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setStatusMsg(json.message);
    } catch {
      setError("Network error while changing password.");
    } finally {
      setChangingPw(false);
    }
  }

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />;
  }

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-[#4338CA]">
            <UserCog className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#172554]">Profile & Learning Settings</h2>
            <p className="text-sm text-[#64748B]">
              Customize your English proficiency level, daily speaking goal, and AI tutor preferences.
            </p>
          </div>
        </div>
      </Card>

      {statusMsg && <Alert variant="success">{statusMsg}</Alert>}
      {error && <Alert variant="error">{error}</Alert>}

      <form onSubmit={handleSaveProfile} className="space-y-6">
        <Card>
          <h3 className="text-base font-bold text-[#172554]">Personal & Learning Profile</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-bold uppercase text-[#64748B]">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#172554] outline-none focus:border-[#4338CA]"
              />
            </div>

            <div>
              <label htmlFor="prof-email" className="block text-xs font-bold uppercase text-[#64748B]">
                Email Address
              </label>
              <input
                id="prof-email"
                type="email"
                disabled
                value={email}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#64748B]"
              />
            </div>

            <div>
              <label htmlFor="prof-level" className="block text-xs font-bold uppercase text-[#64748B]">
                English Proficiency Level
              </label>
              <select
                id="prof-level"
                value={proficiencyLevel}
                onChange={(e) =>
                  setProficiencyLevel(e.target.value as "beginner" | "intermediate" | "advanced")
                }
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#172554] outline-none focus:border-[#4338CA]"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label htmlFor="prof-diff" className="block text-xs font-bold uppercase text-[#64748B]">
                Preferred Exercise Difficulty
              </label>
              <select
                id="prof-diff"
                value={preferredDifficulty}
                onChange={(e) =>
                  setPreferredDifficulty(e.target.value as "beginner" | "intermediate" | "advanced")
                }
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#172554] outline-none focus:border-[#4338CA]"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label htmlFor="prof-target" className="block text-xs font-bold uppercase text-[#64748B]">
                Daily Practice Target (Minutes)
              </label>
              <input
                id="prof-target"
                type="number"
                min={5}
                max={180}
                value={dailyTarget}
                onChange={(e) => setDailyTarget(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#172554] outline-none focus:border-[#4338CA]"
              />
            </div>

            <div>
              <label htmlFor="prof-native" className="block text-xs font-bold uppercase text-[#64748B]">
                Native Language (Optional)
              </label>
              <input
                id="prof-native"
                type="text"
                value={nativeLanguage}
                onChange={(e) => setNativeLanguage(e.target.value)}
                placeholder="e.g., Tamil, Hindi, Spanish"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#172554] outline-none focus:border-[#4338CA]"
              />
            </div>
          </div>

          <div className="mt-4">
            <p className="text-xs font-bold uppercase text-[#64748B]">Learning Goals</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {GOAL_OPTIONS.map((goal) => {
                const active = learningGoals.includes(goal);
                return (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => toggleGoal(goal)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "border-[#4338CA] bg-indigo-50 text-[#4338CA]"
                        : "border-slate-200 bg-white text-[#64748B] hover:border-slate-300"
                    }`}
                  >
                    {goal}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="prof-bio" className="block text-xs font-bold uppercase text-[#64748B]">
              Short Bio / Context (Optional)
            </label>
            <textarea
              id="prof-bio"
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Final-year computer science student preparing for software engineering interviews."
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#172554] outline-none focus:border-[#4338CA]"
            />
          </div>
        </Card>

        <Card>
          <h3 className="text-base font-bold text-[#172554]">Application Preferences</h3>
          <div className="mt-4 space-y-3 text-sm">
            <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-3.5">
              <div>
                <p className="font-semibold text-[#172554]">Auto-Submit Voice Recording for Evaluation</p>
                <p className="text-xs text-[#64748B]">
                  Automatically submit captured speech transcripts for AI evaluation when stopping Voice Practice
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.voiceAutoSubmit}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, voiceAutoSubmit: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300 text-[#4338CA]"
              />
            </label>

            <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-3.5">
              <div>
                <p className="font-semibold text-[#172554]">Show Detailed Grammar Explanations</p>
                <p className="text-xs text-[#64748B]">Display plain-English rule breakdowns in Grammar Checker</p>
              </div>
              <input
                type="checkbox"
                checked={settings.showGrammarExplanations}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, showGrammarExplanations: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300 text-[#4338CA]"
              />
            </label>

            <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-3.5">
              <div>
                <p className="font-semibold text-[#172554]">Preferred Text-to-Speech Rate</p>
                <p className="text-xs text-[#64748B]">Speed used when listening to generated speeches or tutor replies</p>
              </div>
              <select
                value={settings.preferredSpeechRate}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, preferredSpeechRate: Number(e.target.value) }))
                }
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#172554]"
              >
                <option value={0.85}>0.85x (Slower)</option>
                <option value={1}>1.0x (Natural)</option>
                <option value={1.15}>1.15x (Brisk)</option>
              </select>
            </label>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <p className="font-semibold text-[#172554]">Daily Email Reminders (Unavailable)</p>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Scheduled daily practice reminder emails require a background cron worker and SMTP server, which are not enabled in this local deployment.
              </p>
            </div>
          </div>

          <div className="mt-5 flex justify-end">
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" />
              Save Profile & Settings
            </Button>
          </div>
        </Card>
      </form>

      {hasPassword && (
        <Card>
          <div className="flex items-center gap-2">
            <Lock className="h-4.5 w-4.5 text-[#4338CA]" />
            <h3 className="text-base font-bold text-[#172554]">Account Security — Change Password</h3>
          </div>
          <form onSubmit={handlePasswordChange} className="mt-4 grid gap-4 sm:grid-cols-3">
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#172554] outline-none focus:border-[#4338CA]"
            />
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (8+ chars, letters + numbers)"
              className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#172554] outline-none focus:border-[#4338CA]"
            />
            <Button type="submit" variant="outline" loading={changingPw}>
              Update Password
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
