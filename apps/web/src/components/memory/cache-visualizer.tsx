"use client";

import { ArrowDown, ChevronRight, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";

type AccessOrder = "row-major" | "column-major";

const N = 8;
const ELEMENTS_PER_LINE = 4;
const L1_LINES = 4;

function accessIndex(step: number, order: AccessOrder): number {
  if (order === "row-major") return step;
  return (step % N) * N + Math.floor(step / N);
}

function simulate(order: AccessOrder, throughStep: number) {
  const cache: number[] = [];
  let hits = 0;
  let misses = 0;
  let currentHit = false;
  for (let step = 0; step <= throughStep; step += 1) {
    const line = Math.floor(accessIndex(step, order) / ELEMENTS_PER_LINE);
    const found = cache.indexOf(line);
    currentHit = found >= 0;
    if (currentHit) {
      hits += 1;
      cache.splice(found, 1);
    } else {
      misses += 1;
      if (cache.length === L1_LINES) cache.shift();
    }
    cache.push(line);
  }
  return { cache, hits, misses, currentHit };
}

export function CacheVisualizer() {
  const [order, setOrder] = useState<AccessOrder>("row-major");
  const [step, setStep] = useState(0);
  const [aligned, setAligned] = useState(false);
  const state = useMemo(() => simulate(order, step), [order, step]);
  const current = accessIndex(step, order);
  const currentLine = Math.floor(current / ELEMENTS_PER_LINE);
  const row = Math.floor(current / N);
  const column = current % N;

  function selectOrder(next: AccessOrder) {
    setOrder(next);
    setStep(0);
  }

  return (
    <section className="cache-workbench">
      <header className="cache-banner">
        <div><strong>MEMORY HIERARCHY MODEL</strong><span>Registers → L1 → L2 → L3 → RAM → SSD / storage</span></div>
        <p>Modelo simplificado: linhas de 16 B e L1 de quatro linhas deixam o padrão visível. CPUs reais costumam usar parâmetros e políticas diferentes; meça o hardware alvo.</p>
      </header>

      <aside className="cache-source-panel">
        <span>ACCESS PATTERN · C/C++ row-major layout</span>
        <div className="cache-order-buttons">
          <button type="button" data-active={order === "row-major"} onClick={() => selectOrder("row-major")}><code>matrix[row][column]</code><small>column no loop interno</small></button>
          <button type="button" data-active={order === "column-major"} onClick={() => selectOrder("column-major")}><code>matrix[row][column]</code><small>row no loop interno · stride 32 B</small></button>
        </div>
        <pre>{order === "row-major" ? `for (int row = 0; row < N; ++row)\n  for (int column = 0; column < N; ++column)\n    sum += matrix[row][column];` : `for (int column = 0; column < N; ++column)\n  for (int row = 0; row < N; ++row)\n    sum += matrix[row][column];`}</pre>
        <dl>
          <div><dt>access</dt><dd>[{row}][{column}]</dd></div>
          <div><dt>byte offset</dt><dd>{current * 4} B</dd></div>
          <div><dt>cache line</dt><dd>#{currentLine}</dd></div>
          <div><dt>result</dt><dd data-hit={state.currentHit}>{state.currentHit ? "L1 HIT" : "L1 MISS"}</dd></div>
          <div><dt>hit / miss</dt><dd>{state.hits} / {state.misses}</dd></div>
        </dl>
        <div className="cache-step-controls"><button type="button" onClick={() => setStep(0)}><RotateCcw size={11} /></button><input aria-label="Acesso da matriz" type="range" min={0} max={N * N - 1} value={step} onChange={(event) => setStep(Number(event.target.value))} /><button type="button" onClick={() => setStep((value) => Math.min(N * N - 1, value + 1))}><ChevronRight size={12} /></button><span>{step + 1}/64</span></div>
      </aside>

      <div className="cache-matrix-panel">
        <header><span>matrix[8][8] · each cell = int32</span><small>contiguous rows in memory</small></header>
        <div className="cache-matrix">
          {Array.from({ length: N * N }, (_, index) => <button type="button" data-current={index === current} data-line={Math.floor(index / ELEMENTS_PER_LINE) === currentLine} onClick={() => {
            const sequenceStep = order === "row-major" ? index : (index % N) * N + Math.floor(index / N);
            setStep(sequenceStep);
          }} key={index}><small>{Math.floor(index / N)},{index % N}</small><b>{index}</b></button>)}
        </div>
        <div className="cache-line-strip"><span>Fetched line #{currentLine}</span>{Array.from({ length: ELEMENTS_PER_LINE }, (_, index) => currentLine * ELEMENTS_PER_LINE + index).map((value) => <code data-current={value === current} key={value}>matrix[{Math.floor(value / N)}][{value % N}]</code>)}</div>
      </div>

      <aside className="cache-hierarchy-panel">
        <header>WHERE DID THE LOAD GO?</header>
        {["Registers", "L1 Cache", "L2 Cache", "L3 Cache", "RAM", "SSD / Storage"].map((level, index, all) => {
          const active = state.currentHit ? index <= 1 : index <= 4;
          return <div className="cache-level-wrap" key={level}><article data-active={active} data-hit={state.currentHit && index === 1}><span>{level}</span><b>{index === 0 ? "operands" : index === 1 ? `${L1_LINES} lines · LRU model` : index === 4 ? "page resident" : index === 5 ? "file / swap backing" : "next cache level"}</b></article>{index < all.length - 1 ? <ArrowDown size={11} /> : null}</div>;
        })}
        <p><strong>Latência</strong> é o tempo de uma dependência. <strong>Throughput</strong> é o volume sustentado com operações independentes. Um não substitui o outro.</p>
      </aside>

      <footer className="false-sharing-panel">
        <div><strong>FALSE SHARING</strong><span>Threads alteram dados diferentes, mas a unidade de coerência é a mesma cache line.</span></div>
        <div className="false-sharing-line" data-aligned={aligned}><span>Thread A · counter_a</span><i /><span>Thread B · counter_b</span></div>
        <button type="button" onClick={() => setAligned((value) => !value)}>{aligned ? "Remover separação" : "Alinhar em linhas distintas"}</button>
        <p>{aligned ? "Objetos separados evitam ping-pong desta linha; isso não corrige races em um mesmo objeto." : "Writes transferem ownership da linha entre cores mesmo sem compartilhar a variável lógica."}</p>
      </footer>
    </section>
  );
}
