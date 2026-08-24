"use client";

import {
  ArrowRight,
  BookOpenCheck,
  Check,
  CheckCircle2,
  Circle,
  FlaskConical,
  LockKeyhole,
  Route,
  ShieldCheck
} from "lucide-react";
import { useMemo, useState, type CSSProperties } from "react";

export interface InvestigationPathNode {
  readonly label: string;
  readonly value: string;
}

export interface InvestigationSolution {
  readonly finding: string;
  readonly explanation: string;
  readonly hardening: string;
}

export interface InvestigationMission<TTool extends string> {
  readonly id: string;
  readonly sequence: string;
  readonly category: string;
  readonly title: string;
  readonly objective: string;
  readonly context: string;
  readonly concept: string;
  readonly toolId: TTool;
  readonly toolLabel: string;
  readonly evidence: readonly string[];
  readonly path: readonly InvestigationPathNode[];
  readonly method: readonly string[];
  readonly solution: InvestigationSolution;
}

interface InvestigationWorkbenchProps<TTool extends string> {
  readonly eyebrow: string;
  readonly title: string;
  readonly description: string;
  readonly scope: string;
  readonly accent: string;
  readonly missions: readonly InvestigationMission<TTool>[];
  readonly onOpenTool: (tool: TTool) => void;
}

export function InvestigationWorkbench<TTool extends string>({
  eyebrow,
  title,
  description,
  scope,
  accent,
  missions,
  onOpenTool
}: InvestigationWorkbenchProps<TTool>) {
  const [selectedId, setSelectedId] = useState(missions[0]?.id ?? "");
  const [evidenceByMission, setEvidenceByMission] = useState<Record<string, readonly string[]>>({});
  const [hypotheses, setHypotheses] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState<readonly string[]>([]);
  const mission = useMemo(() => missions.find((item) => item.id === selectedId) ?? missions[0], [missions, selectedId]);

  if (!mission) return null;

  const missionId = mission.id;
  const checkedEvidence = evidenceByMission[missionId] ?? [];
  const hypothesis = hypotheses[missionId] ?? "";
  const evidenceReady = checkedEvidence.length === mission.evidence.length;
  const hypothesisReady = hypothesis.trim().length >= 20;
  const canValidate = evidenceReady && hypothesisReady;
  const solutionVisible = revealed.includes(missionId);
  const completion = missions.length === 0 ? 0 : Math.round((revealed.length / missions.length) * 100);

  function toggleEvidence(item: string) {
    setEvidenceByMission((current) => {
      const selected = current[missionId] ?? [];
      return {
        ...current,
        [missionId]: selected.includes(item) ? selected.filter((entry) => entry !== item) : [...selected, item]
      };
    });
  }

  function validateHypothesis() {
    if (!canValidate) return;
    setRevealed((current) => current.includes(missionId) ? current : [...current, missionId]);
  }

  return (
    <section
      className="investigation-workbench"
      style={{ "--investigation-accent": accent } as CSSProperties}
      aria-label={`${eyebrow}: ${title}`}
    >
      <header className="investigation-command-bar">
        <div>
          <span><FlaskConical size={12} />{eyebrow}</span>
          <strong>{title}</strong>
          <p>{description}</p>
        </div>
        <aside>
          <span><ShieldCheck size={12} />{scope}</span>
          <div aria-label={`${completion}% do roteiro concluído`}>
            <i style={{ transform: `scaleX(${completion / 100})` }} />
          </div>
          <code>{revealed.length}/{missions.length} concluídos</code>
        </aside>
      </header>

      <div className="investigation-layout">
        <nav className="investigation-mission-rail" aria-label="Roteiro de missões">
          <header><Route size={12} /><span>ROTEIRO</span><small>{missions.length} casos</small></header>
          <div>
            {missions.map((item) => {
              const done = revealed.includes(item.id);
              return (
                <button
                  type="button"
                  key={item.id}
                  data-active={item.id === mission.id}
                  data-complete={done}
                  onClick={() => setSelectedId(item.id)}
                >
                  <span>{done ? <Check size={11} /> : item.sequence}</span>
                  <div><small>{item.category}</small><strong>{item.title}</strong></div>
                  <ArrowRight size={11} />
                </button>
              );
            })}
          </div>
          <footer><LockKeyhole size={11} /> respostas exigem evidência</footer>
        </nav>

        <main className="investigation-case-file">
          <header>
            <div><span>CASO {mission.sequence}</span><small>{mission.category}</small></div>
            <strong>{mission.title}</strong>
            <p>{mission.context}</p>
          </header>

          <section className="investigation-objective">
            <span>OBJETIVO</span>
            <p>{mission.objective}</p>
            <code>conceito · {mission.concept}</code>
          </section>

          <section className="investigation-path" aria-label="Cadeia de evidências do caso">
            <header><span>CADEIA OBSERVÁVEL</span><small>modelo do sandbox</small></header>
            <div>
              {mission.path.map((node, index) => (
                <div className="investigation-path-fragment" key={`${node.label}-${node.value}`}>
                  <article data-index={String(index + 1).padStart(2, "0")}>
                    <span>{node.label}</span>
                    <strong>{node.value}</strong>
                  </article>
                  {index < mission.path.length - 1 ? <ArrowRight size={13} /> : null}
                </div>
              ))}
            </div>
          </section>

          <section className="investigation-method">
            <header><span>MÉTODO</span><small>observar antes de concluir</small></header>
            <ol>
              {mission.method.map((step, index) => <li key={step}><span>{String(index + 1).padStart(2, "0")}</span><p>{step}</p></li>)}
            </ol>
          </section>

          {solutionVisible ? (
            <section className="investigation-solution" aria-live="polite">
              <header><CheckCircle2 size={14} /><span>CONCLUSÃO VALIDADA</span></header>
              <dl>
                <div><dt>Achado</dt><dd>{mission.solution.finding}</dd></div>
                <div><dt>Por quê</dt><dd>{mission.solution.explanation}</dd></div>
                <div><dt>Correção</dt><dd>{mission.solution.hardening}</dd></div>
              </dl>
            </section>
          ) : null}
        </main>

        <aside className="investigation-notebook">
          <header><BookOpenCheck size={12} /><span>CADERNO DE EVIDÊNCIAS</span><small>{checkedEvidence.length}/{mission.evidence.length}</small></header>
          <section>
            <span>CONFIRME NO LAB</span>
            {mission.evidence.map((item) => {
              const checked = checkedEvidence.includes(item);
              return (
                <button type="button" aria-pressed={checked} data-checked={checked} onClick={() => toggleEvidence(item)} key={item}>
                  {checked ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                  <span>{item}</span>
                </button>
              );
            })}
          </section>
          <label>
            <span>SUA HIPÓTESE <small>mín. 20 caracteres</small></span>
            <textarea
              value={hypothesis}
              onChange={(event) => setHypotheses((current) => ({ ...current, [mission.id]: event.target.value }))}
              placeholder="Descreva a relação entre estado, representação e evidência observada…"
            />
          </label>
          <div className="investigation-readiness" data-ready={canValidate}>
            <p>{evidenceReady ? <Check size={11} /> : <Circle size={11} />} evidências registradas</p>
            <p>{hypothesisReady ? <Check size={11} /> : <Circle size={11} />} hipótese explicada</p>
          </div>
          <footer>
            <button type="button" onClick={() => onOpenTool(mission.toolId)}><ArrowRight size={12} />Abrir {mission.toolLabel}</button>
            <button type="button" data-primary disabled={!canValidate} onClick={validateHypothesis}>
              <CheckCircle2 size={12} />{solutionVisible ? "Conclusão validada" : "Validar hipótese"}
            </button>
          </footer>
        </aside>
      </div>
    </section>
  );
}
