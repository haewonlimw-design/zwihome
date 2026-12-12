import { useQuery } from "@tanstack/react-query";
import { Mail, Users } from "lucide-react";

import { useLang } from "@/hooks/use-lang";
import { supabase } from "@/integrations/supabase/client";
import {
  isInternalMember,
  MEMBERS_LIMIT,
  memberDateTime,
  type AdminMember,
} from "@/lib/admin-members";
import { personName } from "@/lib/admin-transfer";

/**
 * Who signed up, newest first, under the daily numbers on /admin.
 *
 * The list itself comes from `admin_members` (migration 0017), which refuses
 * every caller without the admin role; this component adds no gate of its own,
 * so the addresses never reach anybody else. Internal and test accounts are
 * marked rather than hidden, so the operator knows what the numbers include.
 */
export function AdminMembers({ total }: { total?: number | undefined }) {
  const { t, lang } = useLang();

  const members = useQuery({
    queryKey: ["admin", "members"],
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_members", {
        p_limit: MEMBERS_LIMIT,
      });
      if (error) throw error;
      return (data ?? []) as AdminMember[];
    },
  });

  const rows = members.data ?? [];
  const count = total && total > rows.length ? total : rows.length;

  return (
    <section className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="flex items-center gap-1.5 font-display text-base font-semibold">
          <Users className="size-4" aria-hidden="true" />
          {t("admin.membersTitle")}
        </h2>
        <span className="text-xs text-muted-foreground">
          {t("admin.membersCount", { n: count })}
        </span>
      </div>

      {members.isPending ? (
        <p className="text-sm text-white/60">{t("common.loading")}</p>
      ) : members.isError ? (
        <p className="text-sm text-destructive">{t("admin.membersError")}</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-white/60">{t("admin.membersEmpty")}</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-xs">
            <thead className="bg-secondary text-left">
              <tr>
                <th className="px-2 py-1.5 font-medium">{t("admin.membersColMember")}</th>
                <th className="px-2 py-1.5 font-medium">{t("admin.membersColJoined")}</th>
                <th className="px-2 py-1.5 text-right font-medium">{t("admin.membersColRooms")}</th>
                <th className="px-2 py-1.5 text-right font-medium">
                  {t("admin.membersColAlerts")}
                </th>
                <th className="px-2 py-1.5 text-center font-medium">
                  {t("admin.membersColConsent")}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((member) => {
                const internal = isInternalMember(member);
                return (
                  <tr key={member.id} className="border-t border-border align-top">
                    <td className="px-2 py-1.5">
                      <p className="flex flex-wrap items-center gap-1 font-medium text-foreground">
                        <span className="break-all">{personName(member)}</span>
                        {internal && (
                          <span className="rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground">
                            {t("admin.membersInternal")}
                          </span>
                        )}
                        {member.is_banned && (
                          <span className="rounded-full bg-danger-soft px-1.5 py-0.5 text-[10px] font-normal">
                            {t("admin.membersBanned")}
                          </span>
                        )}
                      </p>
                      <p className="break-all text-muted-foreground">{member.email}</p>
                    </td>
                    <td className="whitespace-nowrap px-2 py-1.5">
                      <p>{memberDateTime(member.signed_up_at, lang)}</p>
                      {member.last_seen_at && (
                        <p className="text-[11px] text-muted-foreground">
                          {t("admin.membersSeen", {
                            when: memberDateTime(member.last_seen_at, lang),
                          })}
                        </p>
                      )}
                    </td>
                    <td className="px-2 py-1.5 text-right tabular-nums">{member.listings_count}</td>
                    <td className="px-2 py-1.5 text-right">
                      {member.alerts_count > 0 ? (
                        <span
                          className="inline-flex items-center gap-1 tabular-nums"
                          title={t("admin.membersAlertsHint")}
                        >
                          <Mail className="size-3 text-muted-foreground" aria-hidden="true" />
                          {member.alerts_count}
                        </span>
                      ) : (
                        <span className="tabular-nums text-muted-foreground">0</span>
                      )}
                    </td>
                    <td className="px-2 py-1.5 text-center" title={t("admin.membersConsentTitle")}>
                      {member.email_alerts ? (
                        <span className="font-medium">✓</span>
                      ) : (
                        <span className="text-muted-foreground">–</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
