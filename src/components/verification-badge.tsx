import { Badge } from "@/components/ui/badge";
import { useLang } from "@/hooks/use-lang";

export type VerifiedType = "none" | "student" | "work" | null | undefined;

/**
 * 🎓 student / 💼 work badge. The organisation's domain rides along as the
 * tooltip so a reader can judge the claim without the member's address ever
 * being shown.
 */
export function VerificationBadge({
  type,
  org,
  showOrg = false,
  className,
}: {
  type: VerifiedType;
  org?: string | null;
  showOrg?: boolean;
  className?: string;
}) {
  const { t } = useLang();
  if (type !== "student" && type !== "work") return null;

  const label = type === "student" ? t("verify.studentBadge") : t("verify.workBadge");
  const emoji = type === "student" ? "🎓" : "💼";
  const title = org ? `${label} · ${org}` : label;

  return (
    <Badge
      variant="outline"
      title={title}
      aria-label={title}
      className={`gap-1 border-transparent bg-success-soft font-medium text-success ${className ?? ""}`}
    >
      <span aria-hidden="true">{emoji}</span>
      {label}
      {showOrg && org ? <span className="text-xs font-normal text-success/80">{org}</span> : null}
    </Badge>
  );
}
