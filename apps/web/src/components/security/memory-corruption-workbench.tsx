"use client";

import {
  Activity,
  ArrowRight,
  Binary,
  Braces,
  Check,
  CircleAlert,
  CopyCheck,
  FileWarning,
  Gauge,
  MemoryStick,
  ShieldCheck
} from "lucide-react";
import Link from "next/link";
import { ProvenanceBadge } from "@/components/ui/lab-system";
import { BUFFER_SIZE, type OverflowModel, type StackSlot } from "./security-lab-model";

interface MemoryCorruptionWorkbenchProps {
  readonly input: string;
  readonly secure: boolean;
  readonly overflow: OverflowModel;
  readonly onInputChange: (value: string) => void;
  readonly onToggleSecure: () => void;
}

const regions: readonly {
  id: StackSlot["region"];
  label: string;
  address: string;
  purpose: string;
}[] = [
  { id: "buffer", label: "buffer[8]", address: "RBP-0x08", purpose: "objeto local" },
  { id: "saved-rbp", label: "saved RBP", address: "RBP+0x00", purpose: "frame anterior" },
  { id: "return-address", label: "return address", address: "RBP+0x08", purpose: "controle preservado" }
];

export function MemoryCorruptionWorkbench({ input, secure, overflow, onInputChange, onToggleSecure }: MemoryCorruptionWorkbenchProps) {
  const copied = secure ? Math.min(input.length, BUFFER_SIZE - 1) : input.length;
  const isWithinBounds = input.length < BUFFER_SIZE;
  const result = secure
    ? input.length >= BUFFER_SIZE ? "CÓPIA LIMITADA" : "INVARIANTE PRESERVADO"
    : overflow.spilled > 0 ? "ASAN INTERROMPE" : "DENTRO DO OBJETO";

  return (
    <section className="security-corruption-workbench" aria-label="Bancada de análise de corrupção de memória">
      <header className="sl-case-command">
        <div>
          <span><FileWarning size={12} />CASO 01 · BOUNDARY CHECK</span>
          <strong>Veja o primeiro byte atravessar o limite do objeto.</strong>
          <p>Compare a cópia vulnerável com a variante limitada e relacione source, frame, byte e diagnóstico.</p>
        </div>
        <div>
          <ProvenanceBadge kind="model" detail="stack frame x86-64 simplificado" />
          <span data-safe={secure}><i />{secure ? "VARIANTE LIMITADA" : "VARIANTE VULNERÁVEL"}</span>
        </div>
      </header>

      <div className="sl-corruption-layout">
        <aside className="sl-source-trace">
          <header><Braces size={12} /><span>SOURCE CONTROLADO</span><small>{secure ? "bounded_copy.cpp" : "vulnerable_copy.cpp"}</small></header>
          <div className="sl-source-code" data-safe={secure}>
            {(secure ? [
              "char buffer[8]{};",
              "size_t copied = std::min(",
              "  input.size(), sizeof buffer - 1);",
              "memcpy(buffer, input.data(), copied);",
              "buffer[copied] = '\\0';"
            ] : [
              "char buffer[8]{};",
              "size_t copied = input.size();",
              "memcpy(buffer, input.data(), copied);",
              "// nenhum bound antes da cópia"
            ]).map((line, index) => (
              <p data-focus={secure ? index === 1 || index === 2 : index === 2} key={line}>
                <span>{String(index + 1).padStart(2, "0")}</span><code>{line}</code>
              </p>
            ))}
          </div>
          <section className="sl-invariant">
            <span>INVARIANTE ESPACIAL</span>
            <code>copied ≤ sizeof(buffer) - 1</code>
            <p data-ok={secure || isWithinBounds}>{secure || isWithinBounds ? <Check size={11} /> : <CircleAlert size={11} />}{secure ? "garantido pelo cálculo do limite" : isWithinBounds ? "verdadeiro para esta entrada" : `quebrado: ${input.length} > ${BUFFER_SIZE - 1}`}</p>
          </section>
          <section className="sl-source-flow">
            {[
              ["ORIGEM", `${input.length} bytes`],
              ["BOUND", secure ? "min(n, 7)" : "ausente"],
              ["STORE", `${copied} bytes`],
              ["RESULTADO", result]
            ].map(([label, value], index) => (
              <div key={label}><span>{String(index + 1).padStart(2, "0")}</span><p><small>{label}</small><strong>{value}</strong></p>{index < 3 ? <ArrowRight size={11} /> : null}</div>
            ))}
          </section>
        </aside>

        <main className="sl-memory-stage">
          <header><MemoryStick size={12} /><span>FRAME / BYTES</span><small>endereços relativos · sem payload executável</small></header>
          <div className="sl-frame-summary">
            <div><span>INPUT</span><strong>{input.length} B</strong></div>
            <div><span>CAPACIDADE ÚTIL</span><strong>{BUFFER_SIZE - 1} B + NUL</strong></div>
            <div><span>SPILL</span><strong data-warn={!secure && overflow.spilled > 0}>{secure ? "0 B" : `${overflow.spilled} B`}</strong></div>
            <div><span>PRIMEIRO STORE ILEGAL</span><strong>{!secure && overflow.spilled > 0 ? "buffer +0x08" : "—"}</strong></div>
          </div>
          <div className="sl-compact-frame">
            {regions.map((region) => {
              const slots = overflow.slots.filter((slot) => slot.region === region.id);
              const hit = region.id === "saved-rbp" ? overflow.rbpHit && !secure : region.id === "return-address" ? overflow.retHit && !secure : false;
              return (
                <article data-region={region.id} data-hit={hit} key={region.id}>
                  <header><span>{region.address}</span><strong>{region.label}</strong><small>{region.purpose}</small></header>
                  <div>
                    {slots.map((slot) => (
                      <code
                        data-filled={Boolean(slot.byte)}
                        data-overwritten={slot.overwritten && !secure}
                        title={`${region.label} +0x${slot.index.toString(16).padStart(2, "0")} · ${slot.byte ?? "vazio"}`}
                        key={slot.id}
                      >
                        <span>+{slot.index.toString(16).padStart(2, "0")}</span>
                        <b>{slot.byte ?? "·"}</b>
                        <small>{slot.byte ? slot.byte.charCodeAt(0).toString(16).padStart(2, "0").toUpperCase() : "--"}</small>
                      </code>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
          <div className="sl-store-timeline">
            <header><Activity size={12} /><span>TIMELINE DO STORE</span><small>{secure ? "limite ativo" : "ASan observa o primeiro acesso inválido"}</small></header>
            <ol>
              <li data-active><span>01</span><div><strong>Entrada medida</strong><small>n = {input.length}</small></div></li>
              <li data-active><span>02</span><div><strong>{secure ? "Limite aplicado" : "Destino resolvido"}</strong><small>{secure ? `copied = ${copied}` : "buffer = RBP-0x08"}</small></div></li>
              <li data-active={copied > 0}><span>03</span><div><strong>Cópia iniciada</strong><small>{Math.min(copied, BUFFER_SIZE)} bytes no objeto</small></div></li>
              <li data-alert={!secure && overflow.spilled > 0} data-active={secure || overflow.spilled > 0}><span>04</span><div><strong>{secure ? "NUL preservado" : overflow.spilled > 0 ? "Boundary cruzado" : "Sem overflow"}</strong><small>{result}</small></div></li>
            </ol>
          </div>
          <footer className="sl-byte-legend"><i data-kind="object" /> objeto <i data-kind="write" /> escrito <i data-kind="spill" /> fora do limite <span>hover revela offset e byte</span></footer>
        </main>

        <aside className="sl-evidence-inspector">
          <header><Gauge size={12} /><span>EXPERIMENTO</span><small>editar → comparar</small></header>
          <label>
            <span>ENTRADA SINTÉTICA <code>{input.length}/32 B</code></span>
            <input aria-label="Input do overflow educacional" value={input} onChange={(event) => onInputChange(event.target.value.slice(0, 32))} />
          </label>
          <div className="sl-input-presets" aria-label="Entradas de teste">
            {[4, 8, 12, 20].map((size) => <button type="button" data-active={input.length === size} onClick={() => onInputChange("A".repeat(size))} key={size}>{size} A</button>)}
          </div>
          <button className="sl-variant-toggle" type="button" data-safe={secure} onClick={onToggleSecure}>
            {secure ? <ShieldCheck size={13} /> : <Binary size={13} />}
            <span><small>COMPARAR COM</small><strong>{secure ? "versão vulnerável" : "versão limitada"}</strong></span>
            <ArrowRight size={12} />
          </button>
          <section className="sl-evidence-stack">
            <header><CopyCheck size={12} /><span>EVIDÊNCIA</span></header>
            <dl>
              <div><dt>Causa</dt><dd>{secure ? "copied recebe o menor limite" : "copied herda input.size()"}</dd></div>
              <div><dt>Sinal</dt><dd>{!secure && overflow.spilled > 0 ? "primeiro write em +0x08" : "nenhum write fora do objeto"}</dd></div>
              <div><dt>Impacto</dt><dd>{!secure && overflow.rbpHit ? "frame adjacente seria afetado" : "frame preservado"}</dd></div>
              <div><dt>Correção</dt><dd>cap explícito + terminação + teste de regressão</dd></div>
            </dl>
          </section>
          <pre className="sl-diagnostic">{secure
            ? "BOUND CHECK\ncopy = min(input, 7)\nterminator = buffer[copy]\nRESULT frame preservado"
            : overflow.asan ?? "ASAN IDLE\nA entrada ainda cabe no objeto.\nUse 12 A para observar o primeiro spill."}</pre>
          <Link className="sl-open-low-level" href="/labs/low-level"><ArrowRight size={12} />Abrir o caso no Low-Level Lab</Link>
        </aside>
      </div>
    </section>
  );
}
