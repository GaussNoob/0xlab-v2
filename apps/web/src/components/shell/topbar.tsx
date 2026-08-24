"use client";

import { Bell, Command, Search, Type } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const contextByPath: Record<string, string> = {
  "/": "bancada / retomar",
  "/learn": "aprendizado / currículo",
  "/learn/c/pointers": "c / ponteiros / endereço e indireção",
  "/learn/c/c-pointers/pointers": "c / ponteiros / modelo de memória",
  "/playground": "playground / main.c",
  "/labs": "laboratórios / índice",
  "/labs/assembly": "laboratórios / assembly",
  "/labs/compiler": "laboratórios / compilador",
  "/labs/graphics": "laboratórios / gráficos",
  "/labs/memory": "laboratórios / memória",
  "/labs/network": "laboratórios / redes",
  "/labs/security": "laboratórios / segurança",
  "/labs/game-security": "laboratórios / segurança de jogos",
  "/labs/low-level": "laboratórios / baixo nível",
  "/labs/windows": "laboratórios / Windows internals",
  "/projects": "projetos / catálogo",
  "/progress": "progresso / visão geral",
  "/review": "revisão / fila",
  "/settings": "configurações"
};

interface TopbarProps {
  readonly onOpenCommand: () => void;
  readonly onCycleTextScale: () => void;
  readonly textScale: "comfortable" | "large" | "extra-large";
}

export function Topbar({ onOpenCommand, onCycleTextScale, textScale }: TopbarProps) {
  const pathname = usePathname();
  const context = contextByPath[pathname] ?? "área de trabalho";

  return (
    <header className="topbar">
      <LinkBrand />
      <div className="topbar-context" aria-label="Contexto atual">
        <span>~/</span>
        <strong>{context}</strong>
      </div>
      <div className="topbar-actions">
        <button className="text-scale-trigger" type="button" onClick={onCycleTextScale} aria-label={`Escala de texto: ${textScale}. Alternar tamanho`} title="Alternar escala de texto">
          <Type size={14} /><span>{textScale === "comfortable" ? "100%" : textScale === "large" ? "+2" : "+4"}</span>
        </button>
        <button className="command-trigger" type="button" onClick={onOpenCommand}>
          <Search size={13} />
          <span>Ir para arquivo, módulo ou ferramenta</span>
          <kbd className="keycap">Ctrl K</kbd>
        </button>
        <Link className="icon-button" href="/review" aria-label="Abrir revisões pendentes" title="Revisões pendentes">
          <Bell size={15} strokeWidth={1.6} />
        </Link>
      </div>
    </header>
  );
}

function LinkBrand() {
  return (
    <Link className="topbar-brand" href="/" aria-label="0xLAB, início">
      <span className="brand-mark">0x</span>
      <span className="brand-copy">LAB</span>
      <span className="brand-channel">// systems</span>
      <Command className="sr-only" />
    </Link>
  );
}
