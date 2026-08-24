---
name: 0xLAB
description: Uma bancada escura e precisa para tornar sistemas internos observáveis.
colors:
  canvas: "#080a0d"
  surface-0: "#0a0d11"
  surface-1: "#0e1217"
  surface-2: "#12171e"
  surface-3: "#171d25"
  surface-hover: "#1b222b"
  line-subtle: "#1b222b"
  line: "#252e39"
  line-strong: "#36414e"
  text-primary: "#e5e9ee"
  text-secondary: "#9ba5b1"
  text-tertiary: "#8b98a5"
  text-disabled: "#7d8996"
  accent: "#71e6c1"
  accent-strong: "#31caa0"
  accent-muted: "rgba(113, 230, 193, 0.1)"
  cyan: "#67c7f3"
  cyan-muted: "rgba(103, 199, 243, 0.11)"
  amber: "#e9b96e"
  amber-muted: "rgba(233, 185, 110, 0.11)"
  violet: "#b6a0f8"
  violet-muted: "rgba(182, 160, 248, 0.11)"
  red: "#f27b7b"
  red-muted: "rgba(242, 123, 123, 0.1)"
  green: "#89d185"
typography:
  display:
    fontFamily: "Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "clamp(40px, 5.4vw, 68px)"
    fontWeight: 470
    lineHeight: 1
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "clamp(28px, 3vw, 42px)"
    fontWeight: 520
    lineHeight: 1.08
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "24px"
    fontWeight: 480
    lineHeight: 1.25
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.7
  label:
    fontFamily: "JetBrains Mono, Cascadia Code, SFMono-Regular, Consolas, monospace"
    fontSize: "11px"
    fontWeight: 650
    lineHeight: 1.4
    letterSpacing: "0.07em"
  code:
    fontFamily: "JetBrains Mono, Cascadia Code, SFMono-Regular, Consolas, monospace"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.65
rounded:
  sm: "3px"
  md: "6px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "18px"
  xl: "28px"
  2xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "#06100d"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0 12px"
    height: "36px"
  button-primary-hover:
    backgroundColor: "#8bf0ce"
    textColor: "#06100d"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0 12px"
    height: "36px"
  button-secondary:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0 12px"
    height: "36px"
  field:
    backgroundColor: "#090c10"
    textColor: "{colors.text-primary}"
    typography: "{typography.code}"
    rounded: "{rounded.sm}"
    padding: "12px"
  panel:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.text-primary}"
    rounded: "0px"
    padding: "18px"
  command-trigger:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.text-tertiary}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0 9px"
    height: "27px"
---

# Design System: 0xLAB

## Overview

**Creative North Star: "A Bancada Observável"**

O 0xLAB se comporta como uma bancada de engenharia aberta durante uma sessão real: escura para sustentar concentração, precisa para permitir comparação e densa porque cada número, endereço e estado pode ser evidência. A interface não imita um terminal como decoração; ela toma emprestados de IDEs a estrutura persistente, os controles compactos e a separação clara entre navegação, conteúdo, ferramenta e status.

A linguagem visual alterna explicação humana em sans-serif com medição técnica em monoespaçada. Cor é um instrumento de leitura: o verde-água confirma atividade e continuidade, enquanto ciano, âmbar, violeta, vermelho e verde distinguem domínios ou estados. Superfícies permanecem quase planas e ganham profundidade por degraus tonais e divisores, reservando sombra para elementos realmente flutuantes.

**Key Characteristics:**
- shell persistente inspirado em IDE, com rail, contexto e status;
- substrato escuro de baixo croma e hierarquia por superfícies próximas;
- cor rara, semântica e ligada a evidência ou estado;
- visualizadores geométricos precisos, nunca ilustração decorativa;
- densidade operacional com piso tipográfico e adaptação móvel explícitos.

## Colors

A paleta usa um espectro carvão frio como infraestrutura e acentos luminosos como sinais de operação, nunca como preenchimento ornamental amplo.

### Primary
- **Pulso de Instrumentação:** indica ação principal, seleção ativa, execução confirmada e conexões observáveis.
- **Pulso Profundo:** sustenta estados ativos de maior contraste e variações de interação.

### Secondary
- **Leitura Ciano:** representa fluxo, rede, memória e relações de inspeção.
- **Sinal Âmbar:** representa arquitetura, atenção e estados intermediários sem caráter de erro.
- **Traço Violeta:** representa abstração, ownership, gráficos e simulação.

### Tertiary
- **Falha Controlada:** comunica erro, corrupção ou condição perigosa dentro de um laboratório.
- **Estado Válido:** diferencia êxito ou estabilidade quando o Pulso de Instrumentação já está comprometido com navegação.

### Neutral
- **Canvas de Oficina:** plano mais profundo da aplicação.
- **Degraus de Superfície:** quatro níveis próximos separam shell, painéis e controles sem sombras permanentes.
- **Linhas de Estrutura:** divisores sutis, normais e fortes definem alinhamento e agrupamento.
- **Escala de Texto Frio:** primário para leitura, secundário para explicação, terciário para metadado e disabled apenas para indisponibilidade real.

### Named Rules

**The Accent Is Evidence Rule.** O acento principal aponta para ação, seleção, progresso real ou dado verificado; nunca colore uma área apenas para criar interesse.

**The Surface Ladder Rule.** Profundidade cotidiana vem da sequência canvas → surface-0 → surface-1 → surface-2; saltar níveis sem mudança funcional quebra a hierarquia.

## Typography

**Display Font:** Inter, com fallbacks de interface do sistema.
**Body Font:** Inter, com fallbacks de interface do sistema.
**Label/Mono Font:** JetBrains Mono, Cascadia Code, SFMono-Regular e Consolas.

**Character:** A sans-serif mantém explicações e ações calmas; a monoespaçada aparece quando alinhamento, leitura de código, caminho, endereço, estado ou medida justificam sua precisão.

### Hierarchy
- **Display** (470, responsivo até 68px, line-height 1): títulos raros de índices e entradas de domínio.
- **Headline** (520, responsivo até 42px, line-height 1.08): retomada de sessão e cabeçalhos de tarefa.
- **Title** (480, 24px, line-height 1.25): nomes de laboratórios, módulos e painéis principais.
- **Body** (400, 13px, line-height 1.7): explicação técnica em medidas de leitura controladas, normalmente até 65–75 caracteres.
- **Label** (650, 11px, tracking 0.07em): dados curtos, estados e títulos operacionais.
- **Code** (400, 14px, line-height 1.65): fonte, assembly e conteúdo editável.

### Named Rules

**The Two Voices Rule.** Sans explica e orienta; mono mede, identifica e alinha. Mono não é fantasia visual para qualquer texto técnico.

**The 11px Floor Rule.** Texto de interface não desce de 11px e código permanece em 14px ou mais; densidade é resolvida por composição, não por ilegibilidade.

## Layout

O shell desktop ocupa a viewport e divide a interface em topbar, activity rail, sidebar contextual, workspace rolável e statusbar. As medidas de referência são 52px para o rail, 264px para a sidebar, 42px para a topbar e 24px para o status. Conteúdo editorial usa containers centrados de 1180–1240px; workbenches densos podem ocupar todo o workspace.

O ritmo recorrente usa 4, 8, 12, 18, 28 e 40px. Grupos internos permanecem estreitos; transições entre assunto, ferramenta ou evidência recebem espaço maior. Abaixo de 920px a sidebar contextual sai do fluxo. Em telas estreitas, o rail cai para 44px, a topbar cresce para 48px para acomodar toque, controles secundários são condensados e grids de conteúdo se tornam colunas únicas sem overflow horizontal.

**The Persistent Frame Rule.** Rail, contexto e status permanecem estáveis enquanto o workspace muda; uma superfície nova não cria um segundo shell dentro do primeiro.

## Elevation & Depth

O sistema é plano por padrão. Hierarquia vem de superfície, borda de 1px e contraste local. O único shadow de elevação sistêmica é o flutuante amplo usado por command palette e overlays que realmente deixam o plano do documento.

### Shadow Vocabulary
- **Flutuação de comando** (`0 18px 60px rgba(0, 0, 0, 0.42)`): command palette e superfícies modais de foco protegido.

### Named Rules

**The Flat-Until-Floating Rule.** Painéis no fluxo usam tonalidade e divisores; sombra aparece apenas quando o componente está fisicamente acima do shell.

## Shapes

A forma dominante é ortogonal. Painéis e tabelas usam cantos retos; controles compactos recebem curvatura mínima de 3px e superfícies flutuantes podem chegar a 6px. Bordas são finas e estruturais. Diagramas podem usar círculos, linhas ou grades quando representam topologia, memória, coordenadas ou medição reais.

**The Instrument Edge Rule.** Não usar pills, cartões excessivamente arredondados ou faixas laterais grossas; a geometria deve parecer ferramenta, não template promocional.

## Components

### Buttons
- **Shape:** compacto e quase ortogonal, com raio pequeno de 3px e altura mínima de 36px.
- **Primary:** fundo Pulso de Instrumentação, texto escuro e peso firme; reservado à próxima ação inequívoca.
- **Hover / Focus:** hover clareia o acento; foco usa contorno visível de 2px com offset, sem depender apenas de cor interna.
- **Secondary:** surface-2 com borda estrutural; ganha contraste de borda e texto no hover.

### Chips
- **Style:** tags técnicas são retangulares, monoespaçadas e contornadas por linha sutil; fundo permanece transparente ou recebe tonalidade semântica mínima.
- **State:** seleção altera borda, texto e um fundo de baixa opacidade; não transforma tags em botões-pill.

### Cards / Containers
- **Corner Style:** reto por padrão; 3px apenas quando o elemento é interativo.
- **Background:** surface-1 sobre canvas, com surface-2 para subcontroles.
- **Shadow Strategy:** nenhuma sombra no fluxo.
- **Border:** linha estrutural de 1px.
- **Internal Padding:** 12–18px em conteúdo denso, 28–40px em entradas editoriais.

### Inputs / Fields
- **Style:** fundo quase-canvas, borda de 1px, mono de 13–14px e padding de 12–14px.
- **Focus:** caret e borda assumem a cor do contexto; foco global permanece visível.
- **Error / Disabled:** erro usa Falha Controlada; disabled reduz contraste sem ocultar o rótulo ou a razão do bloqueio.

### Navigation
- O rail usa ícones Lucide de traço consistente e alvos de 44–45px. A rota ativa combina texto primário e marcador de 2px. A sidebar organiza curso e estado de aula; no mobile ela desaparece em vez de comprimir o conteúdo.

### Provenance Badge
- Badge compacto de 24px que diferencia artefato real, simulação e indisponibilidade. A cor identifica a categoria e o texto explicita sua proveniência; o badge nunca tenta fazer uma simulação parecer captura real.

## Do's and Don'ts

### Do:
- **Do** usar o acento principal para ação, foco, seleção ou evidência verificável.
- **Do** manter explicação em sans e reservar mono para código, caminho, estado, endereço e medida.
- **Do** adaptar densidade ocultando ou reordenando regiões antes de reduzir texto.
- **Do** usar grades somente dentro de canvas, mapas, topologias e superfícies de medição reais.
- **Do** identificar execução real, simulação e referência estática com proveniência explícita.

### Don't:
- **Don't** inventar relógios, telemetria, progresso, atividade ou status para preencher a composição.
- **Don't** usar kicker monoespaçado sobre hero apenas para sinalizar estética técnica.
- **Don't** aplicar grades bidirecionais ao fundo geral da página.
- **Don't** animar width, height, padding ou margin; usar transform e opacity para estados leves.
- **Don't** introduzir pills, glassmorphism decorativo, gradiente de texto ou borda lateral colorida grossa.
