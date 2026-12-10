"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Mail, Users, Send, Trash2, Pencil, Search, Plus } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { API_ROUTES } from "@/config/api-routes";
import { showSuccess, showError } from "@/lib/toast-helper";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { NewsletterCampaign, NewsletterSubscriber } from "@/types/newsletter";
import { useRouter } from "next/navigation";

const fmtDate = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : "—";

export default function NewsletterPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [confirmSendId, setConfirmSendId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteCampaignTarget, setDeleteCampaignTarget] = useState<NewsletterCampaign | null>(null);
  const [removeSubscriberTarget, setRemoveSubscriberTarget] = useState<NewsletterSubscriber | null>(null);
  const [dialogBusy, setDialogBusy] = useState(false);

  const campaignsQuery = useQuery({
    queryKey: ["newsletter-campaigns"],
    queryFn: async () => {
      const res = await apiClient<any>(`${API_ROUTES.NEWSLETTER_CAMPAIGNS}?take=50`);
      const payload = (res as any)?.data ?? res;
      return (payload?.data ?? []) as NewsletterCampaign[];
    },
  });

  const subscribersQuery = useQuery({
    queryKey: ["newsletter-subscribers", search],
    queryFn: async () => {
      const q = search ? `&search=${encodeURIComponent(search)}` : "";
      const res = await apiClient<any>(`${API_ROUTES.NEWSLETTER_SUBSCRIBERS}?take=50${q}`);
      const payload = (res as any)?.data ?? res;
      return {
        rows: (payload?.data ?? []) as NewsletterSubscriber[],
        total: payload?.total ?? 0,
        stats: payload?.stats ?? { total: 0, active: 0, unsubscribed: 0 },
      };
    },
  });

  const campaigns = campaignsQuery.data ?? [];
  const subs = subscribersQuery.data;
  const sentCampaigns = campaigns.filter((c) => c.status === "sent").length;

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["newsletter-campaigns"] });
    queryClient.invalidateQueries({ queryKey: ["newsletter-subscribers"] });
  };

  const handleSend = async (campaign: NewsletterCampaign) => {
    setBusyId(campaign.id);
    try {
      const res = await apiClient<any>(`${API_ROUTES.NEWSLETTER_CAMPAIGNS}/${campaign.id}/send`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      const data = (res as any)?.data ?? res;
      showSuccess(`Sent to ${data?.sentCount ?? 0} subscribers${data?.failedCount ? ` (${data.failedCount} failed)` : ""}`);
      setConfirmSendId(null);
      refresh();
    } catch (e: any) {
      showError(e?.message || "Failed to send the newsletter");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteCampaign = async () => {
    if (!deleteCampaignTarget) return;
    setDialogBusy(true);
    try {
      await apiClient(`${API_ROUTES.NEWSLETTER_CAMPAIGNS}/${deleteCampaignTarget.id}`, { method: "DELETE" });
      showSuccess("Newsletter deleted");
      setDeleteCampaignTarget(null);
      refresh();
    } catch (e: any) {
      showError(e?.message || "Failed to delete");
    } finally {
      setDialogBusy(false);
    }
  };

  const handleRemoveSubscriber = async () => {
    if (!removeSubscriberTarget) return;
    setDialogBusy(true);
    try {
      await apiClient(`${API_ROUTES.NEWSLETTER_SUBSCRIBERS}/${removeSubscriberTarget.id}`, { method: "DELETE" });
      showSuccess("Subscriber removed");
      setRemoveSubscriberTarget(null);
      refresh();
    } catch (e: any) {
      showError(e?.message || "Failed to remove subscriber");
    } finally {
      setDialogBusy(false);
    }
  };

  const cardCls = "rounded-md border border-slate-200 bg-white shadow-xs";
  const thCls = "px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400";
  const tdCls = "px-4 py-3 text-sm text-slate-700";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Newsletter</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Subscribers join from the footer of your store. Create a newsletter and send it to all of them.
          </p>
        </div>
        <Link
          href="/dashboard/newsletter/new"
          className="bg-primarymain flex items-center gap-2 rounded-md px-4 py-2 text-xs text-white duration-200 ease-in-out hover:bg-secondarymain"
        >
          <Plus className="size-4" />
          <span>New Newsletter</span>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Total subscribers", value: subs?.stats.total ?? 0, icon: Users },
          { label: "Active subscribers", value: subs?.stats.active ?? 0, icon: Mail },
          { label: "Unsubscribed", value: subs?.stats.unsubscribed ?? 0, icon: Users },
          { label: "Campaigns sent", value: sentCampaigns, icon: Send },
        ].map((stat) => (
          <div key={stat.label} className={`${cardCls} flex items-center gap-3 p-4`}>
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-100 text-slate-500">
              <stat.icon className="h-4 w-4" />
            </span>
            <div>
              <p className="text-lg font-bold leading-none text-slate-900">{stat.value}</p>
              <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-slate-400">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Campaigns */}
      <div className={cardCls}>
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-900">Newsletters</h2>
        </div>
        {campaignsQuery.isLoading ? (
          <p className="px-5 py-8 text-sm text-slate-400">Loading…</p>
        ) : campaigns.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <Mail className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-700">No newsletters yet</p>
            <p className="mt-1 text-xs text-slate-400">Create your first newsletter and send it to your subscribers.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className={thCls}>Subject</th>
                  <th className={thCls}>Status</th>
                  <th className={thCls}>Sent to</th>
                  <th className={thCls}>Created</th>
                  <th className={`${thCls} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => (
                  <tr
                    key={c.id}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest("button, a, input, select, textarea")) return;
                      router.push(`/dashboard/newsletter/${c.id}/edit`);
                    }}
                    className="cursor-pointer border-b border-slate-50 last:border-0 hover:bg-slate-50/60"
                  >
                    <td className={`${tdCls} font-medium text-slate-900`}>{c.subject}</td>
                    <td className={tdCls}>
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                          c.status === "sent" ? "text-emerald-600" : c.status === "sending" ? "text-amber-600" : "text-slate-500"
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${c.status === "sent" ? "bg-emerald-500" : c.status === "sending" ? "bg-amber-500" : "bg-slate-300"}`} />
                        {c.status === "sent" ? "Sent" : c.status === "sending" ? "Sending…" : "Draft"}
                      </span>
                    </td>
                    <td className={tdCls}>{c.status === "sent" ? `${c.sentCount} subscribers` : "—"}</td>
                    <td className={tdCls}>{fmtDate(c.createdAt)}</td>
                    <td className={`${tdCls} text-right`}>
                      <div className="flex items-center justify-end gap-1.5">
                        {c.status === "draft" && (
                          <>
                            <Link
                              href={`/dashboard/newsletter/${c.id}/edit`}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                            >
                              <Pencil className="h-3 w-3" /> Edit
                            </Link>
                            {confirmSendId === c.id ? (
                              <>
                                <button
                                  onClick={() => handleSend(c)}
                                  disabled={busyId === c.id}
                                  className="rounded-md bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                >
                                  {busyId === c.id ? "Sending…" : `Confirm send to ${subs?.stats.active ?? 0}`}
                                </button>
                                <button
                                  onClick={() => setConfirmSendId(null)}
                                  className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={() => setConfirmSendId(c.id)}
                                className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                              >
                                <Send className="h-3 w-3" /> Send
                              </button>
                            )}
                            <button
                              onClick={() => setDeleteCampaignTarget(c)}
                              className="rounded-md border border-slate-200 p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500"
                              aria-label="Delete newsletter"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                        {c.status === "sent" && <span className="text-xs text-slate-400">{fmtDate(c.sentAt)}</span>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Subscribers */}
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-900">Subscribers {subs ? `(${subs.total})` : ""}</h2>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search email…"
              className="w-56 rounded-md border border-slate-300 py-2 pl-8 pr-3 text-sm focus:border-slate-500 focus:outline-none"
            />
          </div>
        </div>
        {subscribersQuery.isLoading ? (
          <p className="px-5 py-8 text-sm text-slate-400">Loading…</p>
        ) : !subs || subs.rows.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <Users className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-700">No subscribers yet</p>
            <p className="mt-1 text-xs text-slate-400">
              When customers subscribe from the footer of your store, they will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className={thCls}>Email</th>
                  <th className={thCls}>Status</th>
                  <th className={thCls}>Source</th>
                  <th className={thCls}>Subscribed</th>
                  <th className={`${thCls} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {subs.rows.map((sub) => (
                  <tr key={sub.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60">
                    <td className={`${tdCls} font-medium text-slate-900`}>{sub.email}</td>
                    <td className={tdCls}>
                      <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${sub.status === "subscribed" ? "text-emerald-600" : "text-slate-400"}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${sub.status === "subscribed" ? "bg-emerald-500" : "bg-slate-300"}`} />
                        {sub.status === "subscribed" ? "Subscribed" : "Unsubscribed"}
                      </span>
                    </td>
                    <td className={tdCls}>{sub.source}</td>
                    <td className={tdCls}>{fmtDate(sub.subscribedAt)}</td>
                    <td className={`${tdCls} text-right`}>
                      <button
                        onClick={() => setRemoveSubscriberTarget(sub)}
                        className="rounded-md border border-slate-200 p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500"
                        aria-label={`Remove ${sub.email}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AlertDialog open={!!deleteCampaignTarget} onOpenChange={(open) => !open && setDeleteCampaignTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete newsletter</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the draft "{deleteCampaignTarget?.subject}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={dialogBusy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteCampaign}
              disabled={dialogBusy}
              className="bg-red-500 text-white hover:bg-red-600"
            >
              {dialogBusy ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!removeSubscriberTarget} onOpenChange={(open) => !open && setRemoveSubscriberTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove subscriber</AlertDialogTitle>
            <AlertDialogDescription>
              Remove {removeSubscriberTarget?.email} from the subscriber list? They will stop receiving
              newsletters and would need to subscribe again from the footer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={dialogBusy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemoveSubscriber}
              disabled={dialogBusy}
              className="bg-red-500 text-white hover:bg-red-600"
            >
              {dialogBusy ? "Removing..." : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
