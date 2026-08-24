"use client";

import { ArrowDown, Binary, RefreshCcw, ShieldCheck, Zap } from "lucide-react";
import { useMemo, useState } from "react";
import {
  formatAddress,
  parseVirtualAddress,
  toggleAddressBit,
  translateEducationalAddress,
  type EducationalPageSize,
  type EducationalPteFlags,
  type PagingMode
} from "./paging-model";

const defaultFlags: EducationalPteFlags = {
  present: true,
  writable: true,
  user: true,
  executable: false,
  accessed: true,
  dirty: false
};

function flagValue(flags: EducationalPteFlags, frameNumber: bigint, offsetBits: number): bigint {
  return (frameNumber << BigInt(offsetBits))
    | (flags.present ? 1n : 0n)
    | (flags.writable ? 1n << 1n : 0n)
    | (flags.user ? 1n << 2n : 0n)
    | (flags.accessed ? 1n << 5n : 0n)
    | (flags.dirty ? 1n << 6n : 0n)
    | (offsetBits > 12 ? 1n << 7n : 0n)
    | (!flags.executable ? 1n << 63n : 0n);
}

export function PagingVisualizer() {
  const [input, setInput] = useState("0x00007F12_3456_789A");
  const [mode, setMode] = useState<PagingMode>("4-level");
  const [pageSize, setPageSize] = useState<EducationalPageSize>("4 KiB");
  const [flags, setFlags] = useState<EducationalPteFlags>(defaultFlags);
  const [tlbHit, setTlbHit] = useState(false);
  const parsed = parseVirtualAddress(input);
  const walk = useMemo(
    () => translateEducationalAddress(parsed ?? 0n, mode, pageSize, flags),
    [flags, mode, pageSize, parsed]
  );
  const pte = flagValue(flags, walk.frameNumber, walk.offsetBits);

  function setAddress(value: bigint) {
    setInput(formatAddress(value));
    setTlbHit(false);
  }

  function updateFlag(key: keyof EducationalPteFlags) {
    setFlags((current) => ({ ...current, [key]: !current[key] }));
    if (key === "present") setTlbHit(false);
  }

  return (
    <section className="paging-workbench">
      <header className="paging-banner">
        <div><Binary size={15} /><span>PAGING VISUALIZER · x86-64</span></div>
        <p><strong>Simulação educacional.</strong> Os índices seguem o formato arquitetural; PTEs, frames e endereços de tabelas são sintéticos e nunca vêm do host.</p>
      </header>

      <aside className="paging-controls">
        <label className="paging-address-input">
          <span>Virtual Address</span>
          <input value={input} spellCheck={false} aria-invalid={parsed === null} onChange={(event) => { setInput(event.target.value); setTlbHit(false); }} />
          <small>{parsed === null ? "Use até 16 dígitos hexadecimais." : `${walk.canonical ? "canonical" : "non-canonical"} · ${mode}`}</small>
        </label>

        <div className="paging-choice">
          <span>Hierarchy</span>
          {(["4-level", "5-level"] as const).map((value) => <button type="button" data-active={mode === value} onClick={() => { setMode(value); setTlbHit(false); }} key={value}>{value}</button>)}
        </div>
        <div className="paging-choice">
          <span>Page size</span>
          {(["4 KiB", "2 MiB", "1 GiB"] as const).map((value) => <button type="button" data-active={pageSize === value} onClick={() => { setPageSize(value); setTlbHit(false); }} key={value}>{value}</button>)}
        </div>

        <div className="paging-flags">
          <span>PTE / terminal entry</span>
          {([
            ["present", "P"], ["writable", "R/W"], ["user", "U/S"], ["accessed", "A"], ["dirty", "D"]
          ] as const).map(([key, label]) => <button type="button" data-active={flags[key]} onClick={() => updateFlag(key)} key={key}><i />{label}</button>)}
          <button type="button" data-active={!flags.executable} onClick={() => updateFlag("executable")}><i />NX</button>
        </div>

        <button className="paging-reset" type="button" onClick={() => { setInput("0x00007F12_3456_789A"); setMode("4-level"); setPageSize("4 KiB"); setFlags(defaultFlags); setTlbHit(false); }}>
          <RefreshCcw size={12} /> Restaurar cenário
        </button>
      </aside>

      <div className="paging-main">
        <div className="paging-bit-grid" aria-label="Bits do endereço virtual">
          {Array.from({ length: 64 }, (_, index) => 63 - index).map((bit) => {
            const level = walk.levels.find((item) => bit >= item.shift && bit <= item.shift + 8);
            const kind = bit < walk.offsetBits ? "offset" : level?.id.toLowerCase() ?? "canonical";
            const on = parsed === null ? false : ((parsed >> BigInt(bit)) & 1n) === 1n;
            return <button type="button" title={`bit ${bit} · ${kind}`} data-kind={kind} data-on={on} onClick={() => parsed !== null && setAddress(toggleAddressBit(parsed, bit))} key={bit}><small>{bit}</small><b>{on ? "1" : "0"}</b></button>;
          })}
        </div>

        <div className="paging-field-legend">
          {walk.levels.map((level) => <span data-kind={level.id.toLowerCase()} key={level.id}><b>{level.id}</b> bits {level.bits} · index {level.index}</span>)}
          <span data-kind="offset"><b>OFFSET</b> bits {walk.offsetBits - 1}:0 · {formatAddress(walk.offset, Math.ceil(walk.offsetBits / 4))}</span>
        </div>

        <section className="tlb-gate" data-hit={tlbHit && flags.present && walk.canonical}>
          <div><Zap size={13} /><strong>TLB lookup</strong><span>VPN + ASID/PCID (conceitual)</span></div>
          <button type="button" disabled={!flags.present || !walk.canonical} onClick={() => setTlbHit((value) => !value)}>{tlbHit ? "Forçar miss e caminhar" : "Simular TLB hit"}</button>
          <p>{tlbHit && flags.present && walk.canonical ? "Hit: a tradução cached evita o page-table walk neste acesso." : "Miss: o modelo percorre a hierarquia; hardware real possui caches de tradução adicionais."}</p>
        </section>

        <div className="paging-walk" data-bypassed={tlbHit && flags.present && walk.canonical}>
          {walk.levels.map((level, index) => (
            <span className="paging-level-wrap" key={level.id}>
              <article className="paging-level-card">
                <header><b>{level.id}</b><small>bits {level.bits}</small></header>
                <strong>index {level.index}</strong>
                <code>entry {formatAddress(level.entryAddress)}</code>
                <span>{index === walk.levels.length - 1 ? (pageSize === "4 KiB" ? "PTE" : `${pageSize} huge-page entry`) : "next table →"}</span>
              </article>
              {index < walk.levels.length - 1 ? <ArrowDown size={13} /> : null}
            </span>
          ))}
        </div>

        <div className="paging-result" data-outcome={walk.outcome}>
          <article>
            <span>Terminal entry (synthetic)</span>
            <code>{formatAddress(pte)}</code>
            <small>P {Number(flags.present)} · RW {Number(flags.writable)} · US {Number(flags.user)} · A {Number(flags.accessed)} · D {Number(flags.dirty)} · PS {Number(walk.offsetBits > 12)} · NX {Number(!flags.executable)}</small>
          </article>
          <ArrowDown size={14} />
          <article>
            <span>Physical frame + offset</span>
            <code>{walk.physicalAddress === null ? "—" : formatAddress(walk.physicalAddress)}</code>
            <small>PFN {formatAddress(walk.frameNumber, 10)} + offset {formatAddress(walk.offset, Math.ceil(walk.offsetBits / 4))}</small>
          </article>
          <div className="paging-outcome"><ShieldCheck size={14} /><strong>{walk.outcome === "translated" ? "TRANSLATED" : walk.outcome === "not-present" ? "PAGE FAULT · PRESENT=0" : "#GP · NON-CANONICAL"}</strong><p>{walk.outcome === "translated" ? "Permissions ainda são verificadas: write, user/supervisor e NX podem gerar fault mesmo com tradução presente." : walk.outcome === "not-present" ? "O OS pode demand-page, mapear backing ou rejeitar o acesso; o fault não implica necessariamente erro fatal." : "O endereço falha antes de uma tradução normal nesta configuração arquitetural."}</p></div>
        </div>
      </div>

      <footer className="paging-connections">
        <span>pointer C/C++</span><ArrowDown size={10} /><span>virtual address</span><ArrowDown size={10} /><span>TLB / page tables</span><ArrowDown size={10} /><span>frame + offset</span><ArrowDown size={10} /><span>cache / RAM</span>
        <p>Guard pages, copy-on-write, mapped files e kernel/user separation são políticas construídas sobre mappings e faults; não são novos tipos de endereço.</p>
      </footer>
    </section>
  );
}
