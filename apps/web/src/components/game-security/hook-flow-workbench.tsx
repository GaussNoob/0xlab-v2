"use client";

import { ArrowRight, Braces, Check, Cpu, FileCode2, GitBranch, Play, RotateCcw, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ProvenanceBadge } from "@/components/ui/lab-system";
import {
  afterHookFlow,
  beforeHookFlow,
  formatHookAddress,
  hookAddresses,
  hookTechniques,
  interceptedCall,
  littleEndianBytes,
  originalCall,
  type HookFlowNode,
  type HookTechniqueId
} from "./hook-lab-model";

interface HookFlowWorkbenchProps {
  readonly hooked: boolean;
  readonly health: number;
  readonly log: readonly string[];
  readonly onInstall: () => void;
  readonly onRemove: () => void;
  readonly onInvoke: () => void;
}

function ByteSequence({ bytes, changed }: { readonly bytes: readonly string[]; readonly changed?: boolean }) {
  return <code className="hook-byte-sequence" data-changed={changed}>{bytes.map((byte, index) => <span key={`${index}-${byte}`}>{byte}</span>)}</code>;
}

function FlowLane({ label, nodes, activeId, enabled }: {
  readonly label: string;
  readonly nodes: readonly HookFlowNode[];
  readonly activeId: HookFlowNode["id"] | undefined;
  readonly enabled: boolean;
}) {
  return (
    <div className="hook-flow-lane" data-enabled={enabled}>
      <header><span>{label}</span><small>{enabled ? "FLUXO ATIVO" : "REFERÊNCIA"}</small></header>
      <div>
        {nodes.map((node, index) => (
          <div className="hook-flow-segment" key={`${label}-${node.id}`}>
            <article data-role={node.role} data-active={activeId === node.id}>
              <i>{index + 1}</i>
              <span><strong>{node.label}</strong><small>{node.detail}</small><code>{formatHookAddress(node.address)}</code></span>
            </article>
            {index < nodes.length - 1 ? <ArrowRight aria-hidden="true" size={14} /> : null}
          </div>
        ))}
      </div>
    </div>
  );
}

export function HookFlowWorkbench({ hooked, health, log, onInstall, onRemove, onInvoke }: HookFlowWorkbenchProps) {
  const [techniqueId, setTechniqueId] = useState<HookTechniqueId>("function-pointer");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [lastHealth, setLastHealth] = useState(health);
  const timers = useRef<number[]>([]);
  const technique = hookTechniques.find((item) => item.id === techniqueId) ?? hookTechniques[0]!;
  const activeFlow = hooked ? afterHookFlow : beforeHookFlow;
  const activeNode = activeIndex === null ? undefined : activeFlow[activeIndex];
  const iatBefore = useMemo(() => littleEndianBytes(hookAddresses.original, 8), []);
  const iatAfter = useMemo(() => littleEndianBytes(hookAddresses.hook, 8), []);

  const clearTimers = () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  function invoke() {
    clearTimers();
    setLastHealth(health);
    setActiveIndex(0);
    onInvoke();
    for (let index = 1; index < activeFlow.length; index += 1) {
      timers.current.push(window.setTimeout(() => setActiveIndex(index), index * 310));
    }
    timers.current.push(window.setTimeout(() => setActiveIndex(null), activeFlow.length * 310 + 420));
  }

  return (
    <section className="hook-workbench" aria-label="Laboratório visual de hooks controlados">
      <header className="hook-commandbar">
        <div>
          <ProvenanceBadge kind="model" detail="endereços e bytes representativos" />
          <ProvenanceBadge kind="simulation" detail="processo fictício do 0xLAB" />
        </div>
        <p><ShieldCheck size={12} /> Escopo: funções e memória do próprio artefato didático. Nenhum processo externo.</p>
      </header>

      <div className="hook-technique-tabs" role="tablist" aria-label="Mecanismo estudado">
        {hookTechniques.map((item) => (
          <button type="button" role="tab" aria-selected={techniqueId === item.id} data-active={techniqueId === item.id} onClick={() => setTechniqueId(item.id)} key={item.id}>
            {item.label}
          </button>
        ))}
      </div>

      <div className="hook-main-grid">
        <div className="hook-flow-canvas">
          <FlowLane label="ANTES · chamada direta" nodes={beforeHookFlow} activeId={!hooked ? activeNode?.id : undefined} enabled={!hooked} />
          <FlowLane label="DEPOIS · interceptação controlada" nodes={afterHookFlow} activeId={hooked ? activeNode?.id : undefined} enabled={hooked} />
        </div>

        <aside className="hook-inspector">
          <header><GitBranch size={13} /><span>MECANISMO SELECIONADO</span></header>
          <div className="hook-inspector-copy"><small>{technique.label}</small><h2>{technique.title}</h2><p>{technique.description}</p><em>{technique.boundary}</em></div>
          <dl>
            <div><dt>CALL SITE</dt><dd>{formatHookAddress(hookAddresses.callSite)}</dd></div>
            <div><dt>FUNÇÃO ALVO</dt><dd>{formatHookAddress(hookAddresses.original)}</dd></div>
            <div><dt>FUNÇÃO SUBSTITUTA</dt><dd>{formatHookAddress(hookAddresses.hook)}</dd></div>
            <div><dt>RETORNO</dt><dd>{formatHookAddress(hookAddresses.returnSite)}</dd></div>
          </dl>
          <div className="hook-byte-inspector">
            <span><Cpu size={11} /> CALL rel32 · modelo x86-64</span>
            <label>ANTES <ByteSequence bytes={originalCall.bytes} /></label>
            <label>DEPOIS <ByteSequence bytes={interceptedCall.bytes} changed /></label>
            <small>destino = próxima instrução + rel32 · {interceptedCall.displacement >= 0 ? "+" : ""}0x{Math.abs(interceptedCall.displacement).toString(16).toUpperCase()}</small>
            <span><FileCode2 size={11} /> SLOT IAT · próprio binário</span>
            <label>ANTES <ByteSequence bytes={iatBefore} /></label>
            <label>DEPOIS <ByteSequence bytes={iatAfter} changed /></label>
          </div>
        </aside>
      </div>

      <div className="hook-bottom-grid">
        <section className="hook-execution">
          <header><Braces size={12} /><span>TIMELINE DA CHAMADA</span><small aria-live="polite">HP {lastHealth} → {health}</small></header>
          <ol>
            {activeFlow.map((node, index) => (
              <li data-state={activeIndex === null ? "idle" : index < activeIndex ? "done" : index === activeIndex ? "active" : "queued"} key={`timeline-${node.id}`}>
                <i>{index < (activeIndex ?? -1) ? <Check size={10} /> : index + 1}</i><span><strong>{node.label}</strong><small>{node.detail}</small></span>
              </li>
            ))}
          </ol>
          <div className="hook-actions">
            <button className="gsl-btn" data-kind="primary" type="button" onClick={hooked ? onRemove : onInstall}>{hooked ? <RotateCcw size={12} /> : <GitBranch size={12} />}{hooked ? "Remover hook" : "Instalar hook do lab"}</button>
            <button className="gsl-btn" data-kind="ghost" type="button" onClick={invoke}><Play size={12} /> Chamar ApplyDamage(10)</button>
            <span data-armed={hooked}>{hooked ? "INTERCEPTAÇÃO ARMADA" : "CHAMADA DIRETA"}</span>
          </div>
        </section>

        <section className="hook-console">
          <header><span>LOGGER CONTROLADO</span><small>{hooked ? "observando callback" : "aguardando instalação"}</small></header>
          <pre aria-live="polite">{log.join("\n")}</pre>
          <p><ShieldCheck size={12} /> O logger recebe apenas argumentos emitidos por esta simulação.</p>
        </section>
      </div>
    </section>
  );
}
