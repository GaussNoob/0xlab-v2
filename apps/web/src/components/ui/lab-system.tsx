import type { LucideIcon } from "lucide-react";
import { Box, CircleDashed, FlaskConical, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

export type ProvenanceKind = "artifact" | "simulation" | "model" | "unavailable";

const provenanceCopy: Readonly<Record<ProvenanceKind, { label: string; icon: LucideIcon }>> = {
  artifact: { label: "ARTEFATO REAL", icon: ShieldCheck },
  simulation: { label: "SIMULAÇÃO CONTROLADA", icon: FlaskConical },
  model: { label: "MODELO EDUCACIONAL", icon: Box },
  unavailable: { label: "NÃO CAPTURADO", icon: CircleDashed }
};

interface ProvenanceBadgeProps {
  readonly kind: ProvenanceKind;
  readonly detail?: string;
  readonly className?: string;
}

export function ProvenanceBadge({ kind, detail, className }: ProvenanceBadgeProps) {
  const { label, icon: Icon } = provenanceCopy[kind];
  return (
    <span className={["lab-provenance", className].filter(Boolean).join(" ")} data-kind={kind}>
      <Icon aria-hidden="true" size={11} />
      <strong>{label}</strong>
      {detail ? <small>{detail}</small> : null}
    </span>
  );
}

interface VisualizationBootProps {
  readonly label: string;
  readonly detail?: string;
}

export function VisualizationBoot({ label, detail = "Preparando o visualizador GPU…" }: VisualizationBootProps) {
  return (
    <div className="lab-visualization-boot" role="status" aria-live="polite">
      <span aria-hidden="true"><i /><i /><i /></span>
      <strong>{label}</strong>
      <small>{detail}</small>
    </div>
  );
}

interface WorkbenchEmptyStateProps {
  readonly icon: LucideIcon;
  readonly title: string;
  readonly description: string;
  readonly children?: ReactNode;
}

export function WorkbenchEmptyState({ icon: Icon, title, description, children }: WorkbenchEmptyStateProps) {
  return (
    <div className="workbench-empty-state">
      <span aria-hidden="true"><Icon size={20} /></span>
      <div><strong>{title}</strong><p>{description}</p></div>
      {children ? <div className="workbench-empty-actions">{children}</div> : null}
    </div>
  );
}
