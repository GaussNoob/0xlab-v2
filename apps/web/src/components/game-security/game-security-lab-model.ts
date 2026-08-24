export const PLAYER_OFFSETS = {
  x: 0x00,
  y: 0x04,
  z: 0x08,
  health: 0x0c,
  armor: 0x10
} as const;

export const PLAYER_SIZE = 20;
export const LAB_BASE = 0x140001000;
export const MAX_HEALTH = 100;
export const MAX_STEP_PER_SECOND = 12;

export type GameSecurityView = "arena" | "chains" | "world" | "input" | "hook" | "anticheat" | "network" | "challenges";

export const gameSecurityViews: readonly { id: GameSecurityView; label: string }[] = [
  { id: "arena", label: "Arena / Memória" },
  { id: "chains", label: "Cadeia de ponteiros" },
  { id: "world", label: "Mundo / Mira" },
  { id: "input", label: "Sistema de entrada" },
  { id: "hook", label: "Hook Lab" },
  { id: "anticheat", label: "Mini anti-cheat" },
  { id: "network", label: "Pacotes / Replay" },
  { id: "challenges", label: "Desafios" }
];

export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface LabPlayer {
  readonly id: string;
  readonly name: string;
  readonly position: Vec3;
  readonly health: number;
  readonly armor: number;
  readonly address: number;
}

export interface PointerNode {
  readonly name: string;
  readonly address: number;
  readonly offset: string;
  readonly value: string;
}

export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
  readonly visible: boolean;
  readonly ndcX: number;
  readonly ndcY: number;
  readonly clipW: number;
}

export interface AimSample {
  readonly dx: number;
  readonly dy: number;
  readonly dz: number;
  readonly distance: number;
  readonly yaw: number;
  readonly pitch: number;
  readonly los: boolean;
}

export type AcVerdict = "Ok" | "Integrity" | "ImpossibleHeal" | "SpeedHack" | "SuspiciousInput";

export interface Telemetry {
  readonly health: number;
  readonly x: number;
  readonly y: number;
  readonly dt: number;
  readonly hadInput: boolean;
}

export interface LabPacket {
  readonly seq: number;
  readonly type: "MOVE" | "SHOOT" | "STATE" | "REJECT";
  readonly length: number;
  readonly payload: string;
  readonly checksum: string;
  readonly accepted: boolean;
  readonly reason: string;
}

export interface ReplayEvent {
  readonly time: string;
  readonly label: string;
  readonly detail: string;
}

export interface Challenge {
  readonly id: string;
  readonly sequence: string;
  readonly category: string;
  readonly title: string;
  readonly objective: string;
  readonly context: string;
  readonly concept: string;
  readonly toolId: Exclude<GameSecurityView, "challenges">;
  readonly toolLabel: string;
  readonly evidence: readonly string[];
  readonly path: readonly { label: string; value: string }[];
  readonly method: readonly string[];
  readonly solution: {
    readonly finding: string;
    readonly explanation: string;
    readonly hardening: string;
  };
}

export function encodePlayer(player: Pick<LabPlayer, "position" | "health" | "armor">): Uint8Array {
  const buffer = new ArrayBuffer(PLAYER_SIZE);
  const view = new DataView(buffer);
  view.setFloat32(PLAYER_OFFSETS.x, player.position.x, true);
  view.setFloat32(PLAYER_OFFSETS.y, player.position.y, true);
  view.setFloat32(PLAYER_OFFSETS.z, player.position.z, true);
  view.setInt32(PLAYER_OFFSETS.health, player.health, true);
  view.setInt32(PLAYER_OFFSETS.armor, player.armor, true);
  return new Uint8Array(buffer);
}

export function hexDump(bytes: Uint8Array, base = 0): string {
  const lines: string[] = [];
  for (let offset = 0; offset < bytes.length; offset += 8) {
    const slice = [...bytes.slice(offset, offset + 8)].map((byte) => byte.toString(16).padStart(2, "0")).join(" ");
    lines.push(`${(base + offset).toString(16).padStart(8, "0")}  ${slice}`);
  }
  return lines.join("\n");
}

export function fnv1a(bytes: Uint8Array): string {
  let hash = 0x811c9dc5;
  for (const byte of bytes) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function integrityHash(player: Pick<LabPlayer, "position" | "health" | "armor">, mode: "health-only" | "full-struct"): string {
  if (mode === "health-only") {
    const view = new DataView(new ArrayBuffer(4));
    view.setInt32(0, player.health, true);
    return fnv1a(new Uint8Array(view.buffer));
  }
  return fnv1a(encodePlayer(player));
}

export function length(a: Vec3): number {
  return Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
}

export function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function distance(a: Vec3, b: Vec3): number {
  return length(sub(a, b));
}

export function aimSample(from: Vec3, to: Vec3, obstacleZ: number | null = null): AimSample {
  const delta = sub(to, from);
  const dist = length(delta);
  const horiz = Math.hypot(delta.x, delta.z);
  const yaw = Math.atan2(delta.x, delta.z);
  const pitch = Math.atan2(delta.y, horiz || 1e-6);
  if (obstacleZ === null) {
    return { dx: delta.x, dy: delta.y, dz: delta.z, distance: dist, yaw, pitch, los: true };
  }
  const tHit = (obstacleZ - from.z) / (delta.z || 1e-6);
  const los = !(tHit > 0.04 && tHit < 0.96 && dist > 0.2);
  return { dx: delta.x, dy: delta.y, dz: delta.z, distance: dist, yaw, pitch, los };
}

export function worldToScreen(point: Vec3, camera: Vec3, yaw: number, width: number, height: number, fov = 1.05): ScreenPoint {
  const dx = point.x - camera.x;
  const dy = point.y - camera.y;
  const dz = point.z - camera.z;
  const cos = Math.cos(-yaw);
  const sin = Math.sin(-yaw);
  const vx = dx * cos - dz * sin;
  const vz = dx * sin + dz * cos;
  const clipW = vz;
  if (vz <= 0.12) {
    return { x: width / 2, y: height / 2, visible: false, ndcX: 0, ndcY: 0, clipW };
  }
  const f = 1 / Math.tan(fov / 2);
  const aspect = width / Math.max(1, height);
  const ndcX = (vx / vz) * f / aspect;
  const ndcY = (dy / vz) * f;
  const x = (ndcX * 0.5 + 0.5) * width;
  const y = (1 - (ndcY * 0.5 + 0.5)) * height;
  const visible = ndcX >= -1 && ndcX <= 1 && ndcY >= -1 && ndcY <= 1;
  return { x, y, visible, ndcX, ndcY, clipW };
}

export function checkAntiCheat(prev: Telemetry, now: Telemetry, strong: boolean): { verdict: AcVerdict; explanation: string } {
  if (now.health < 0 || now.health > MAX_HEALTH) {
    return { verdict: "Integrity", explanation: "Health left the legal range [0, 100] without a documented heal/damage event in the lab sim." };
  }
  if (now.health > prev.health + 1) {
    return { verdict: "ImpossibleHeal", explanation: "Health increased faster than the lab heal rate. The Mini AC treats this as an integrity/behavior event, not a real-game bypass." };
  }
  if (!now.hadInput && (Math.abs(now.x - prev.x) > 0.4 || Math.abs(now.y - prev.y) > 0.4)) {
    return { verdict: "SuspiciousInput", explanation: "Position changed without a matching input event in this lab window — the command/state contract broke." };
  }
  if (!strong) {
    return { verdict: "Ok", explanation: "Naive Educational Anti-Cheat only checked health. Position/speed invariants are still unenforced — that is the weakness to patch." };
  }
  const dx = now.x - prev.x;
  const dy = now.y - prev.y;
  const maxStep = MAX_STEP_PER_SECOND * Math.max(now.dt, 1 / 60);
  if (dx * dx + dy * dy > maxStep * maxStep) {
    return { verdict: "SpeedHack", explanation: "Displacement exceeded vmax·dt on the authoritative lab sim. Strong mode adds the missing speed sanity check." };
  }
  return { verdict: "Ok", explanation: "Strong Educational Anti-Cheat: health range, heal rate, input correlation and speed all held for this tick." };
}

export function packetChecksum(seq: number, type: LabPacket["type"], payload: string): string {
  const bytes = new TextEncoder().encode(`${seq}|${type}|${payload}`);
  return fnv1a(bytes);
}

export function buildPacket(seq: number, type: Exclude<LabPacket["type"], "REJECT">, payload: string, lastSeq: number, prev: Vec3): LabPacket {
  const checksum = packetChecksum(seq, type, payload);
  const length = 8 + payload.length;
  if (seq !== lastSeq + 1) {
    return { seq, type: "REJECT", length, payload, checksum, accepted: false, reason: `sequence ${seq} != ${lastSeq + 1}` };
  }
  if (type === "MOVE") {
    const match = payload.match(/x=(-?\d+(?:\.\d+)?),z=(-?\d+(?:\.\d+)?)/);
    const x = match ? Number(match[1]) : prev.x;
    const z = match ? Number(match[2]) : prev.z;
    const dx = x - prev.x;
    const dz = z - prev.z;
    if (dx * dx + dz * dz > 4) {
      return { seq, type: "REJECT", length, payload, checksum, accepted: false, reason: "sanity: displacement > 2 units" };
    }
  }
  return { seq, type, length, payload, checksum, accepted: true, reason: "accepted by lab server" };
}

export function pointerChain(player: LabPlayer, index: number): readonly PointerNode[] {
  const gameState = LAB_BASE;
  const manager = LAB_BASE + 0x220;
  const list = LAB_BASE + 0x480;
  const entity = player.address;
  const position = entity + PLAYER_OFFSETS.x;
  return [
    { name: "GameState", address: gameState, offset: "+0x20", value: `PlayerManager* ${hexAddr(manager)}` },
    { name: "PlayerManager", address: manager, offset: "+0x08", value: `Player** ${hexAddr(list)}` },
    { name: `list[${index}]`, address: list + index * 8, offset: `+0x${(index * 8).toString(16)}`, value: `Player* ${hexAddr(entity)}` },
    { name: "Player", address: entity, offset: "+0x00", value: `Position ${hexAddr(position)}` },
    { name: "Position.x", address: position, offset: "+0x00", value: player.position.x.toFixed(2) },
    { name: "Health", address: entity + PLAYER_OFFSETS.health, offset: "+0x0C", value: String(player.health) }
  ];
}

export function hexAddr(value: number): string {
  return `0x${value.toString(16).toUpperCase()}`;
}

export function formatYaw(radians: number): string {
  return `${((radians * 180) / Math.PI).toFixed(1)}°`;
}

export const initialEntities: readonly LabPlayer[] = [
  { id: "local", name: "LAB_PLAYER", position: { x: 0, y: 1.2, z: 0 }, health: 100, armor: 50, address: LAB_BASE + 0x800 },
  { id: "e1", name: "TRAINING_DRONE_A", position: { x: 4.2, y: 1.2, z: 6.1 }, health: 80, armor: 0, address: LAB_BASE + 0x880 },
  { id: "e2", name: "TRAINING_DRONE_B", position: { x: -3.4, y: 1.2, z: 8.4 }, health: 60, armor: 10, address: LAB_BASE + 0x900 }
];

export const hookSteps = ["Original ApplyDamage", "Hook trampoline", "Lab logger", "Resume original"] as const;

export const challenges: readonly Challenge[] = [
  {
    id: "pos",
    sequence: "01",
    category: "MEMÓRIA / FLOATS",
    title: "Encontre a posição do player",
    objective: "Identifique os offsets de X/Y/Z e prove, por diferença de estado, quais campos um movimento legal altera.",
    context: "O LAB_PLAYER pertence exclusivamente à engine fictícia do 0xLAB. O dump é determinístico e não representa memória de um jogo externo.",
    concept: "layout de struct · float IEEE-754 · little-endian",
    toolId: "arena",
    toolLabel: "Arena / Memória",
    evidence: [
      "Selecionar LAB_PLAYER e registrar o endereço base exibido.",
      "Comparar os bytes de position.x e position.z antes/depois de um passo.",
      "Confirmar que position.y e health permaneceram invariantes."
    ],
    path: [
      { label: "Objeto", value: "LAB_PLAYER" },
      { label: "Struct", value: "Position { x, y, z }" },
      { label: "Offsets", value: "+00 · +04 · +08" },
      { label: "Evidência", value: "diff de 4 bytes" }
    ],
    method: [
      "Capture o estado inicial do inspector sem alterar nenhum campo.",
      "Mova apenas em um eixo e localize o único float que mudou.",
      "Repita no outro eixo e descreva por que Y permanece estável."
    ],
    solution: {
      finding: "x, y e z ocupam +0x00, +0x04 e +0x08 no bloco controlado do player.",
      explanation: "Cada campo é um float de 32 bits; o tick 2.5D escreve apenas X/Z durante WASD, enquanto Y permanece 1,20.",
      hardening: "Ferramentas defensivas devem correlacionar writes com o tick/input esperado, sem tratar uma mudança isolada como verdict."
    }
  },
  {
    id: "struct",
    sequence: "02",
    category: "POINTER CHAIN",
    title: "Descubra a estrutura da entity",
    objective: "Reconstrua o tamanho e os campos da entity seguindo cada load da cadeia de ponteiros do sandbox.",
    context: "A lista contém apenas as três entidades geradas pela engine do lab. Cada seta é um load observável, não uma leitura de PID arbitrário.",
    concept: "indireção · stride · layout contíguo",
    toolId: "chains",
    toolLabel: "Cadeia de ponteiros",
    evidence: [
      "Percorrer GameState → PlayerManager → list[i] sem pular um load.",
      "Registrar o stride de list[i] e o endereço final da entity.",
      "Relacionar +0x0C e +0x10 aos campos health e armor."
    ],
    path: [
      { label: "Raiz", value: "GameState +0x20" },
      { label: "Manager", value: "PlayerManager +0x08" },
      { label: "Lista", value: "base + i × 8" },
      { label: "Entity", value: "sizeof = 20 B" }
    ],
    method: [
      "Selecione uma entity e anote o valor produzido por cada dereference.",
      "Troque o índice e verifique que apenas o slot da lista muda em passos de 8 bytes.",
      "Compare o layout final com o hex viewer e derive sizeof sem adivinhar."
    ],
    solution: {
      finding: "A entity possui 20 bytes: três floats, health e armor; a lista usa ponteiros de 8 bytes.",
      explanation: "list[i] avança i × 8; o ponteiro resultante referencia a struct cujo health está em +0x0C.",
      hardening: "Validar índice, lifetime e ownership da lista evita dereference fora do conjunto controlado."
    }
  },
  {
    id: "distance",
    sequence: "03",
    category: "MATH / LOWERING",
    title: "Identifique o cálculo de distância",
    objective: "Conecte a distância exibida no mundo à expressão vetorial e às operações representativas de assembly.",
    context: "A cena usa coordenadas da simulação controlada; o listing é um modelo educacional de lowering, não um trace real de CPU.",
    concept: "vetores · produto escalar · sqrt",
    toolId: "world",
    toolLabel: "Mundo / Mira",
    evidence: [
      "Registrar dx, dy e dz entre LAB_PLAYER e DRONE_A.",
      "Recalcular dx² + dy² + dz² e comparar com o overlay.",
      "Associar multiplicações/somas do modelo ao cálculo vetorial."
    ],
    path: [
      { label: "Estado", value: "duas posições" },
      { label: "Delta", value: "target - origin" },
      { label: "Norma²", value: "dx² + dy² + dz²" },
      { label: "Saída", value: "sqrt → metros" }
    ],
    method: [
      "Selecione DRONE_A e copie o delta mostrado pelo inspector.",
      "Faça a conta escalar e confirme a mesma ordem de grandeza.",
      "Explique por que mul/add aparecem antes de sqrt no lowering."
    ],
    solution: {
      finding: "A distância é sqrt(dx² + dy² + dz²).",
      explanation: "O modelo usa multiplicações por componente, somas acumuladas e raiz; o overlay consome o mesmo estado da cena.",
      hardening: "Testes devem comparar a implementação com casos conhecidos e tolerância de ponto flutuante."
    }
  },
  {
    id: "camera",
    sequence: "04",
    category: "PIPELINE 3D",
    title: "Como a câmera transforma coordenadas",
    objective: "Siga uma entity de world space até pixels e identifique a condição que a remove do frustum.",
    context: "O World Lab mostra a matriz/câmera fictícia da cena Three.js e valores derivados do mesmo frame controlado.",
    concept: "world → view → clip → NDC → viewport",
    toolId: "world",
    toolLabel: "Mundo / Mira",
    evidence: [
      "Registrar a posição world de DRONE_A e o yaw atual da câmera.",
      "Observar a coordenada projetada em NDC e depois em pixels.",
      "Girar a câmera até o inspector indicar clip.w ≤ 0."
    ],
    path: [
      { label: "World", value: "entity.position" },
      { label: "View", value: "camera inverse" },
      { label: "Clip / NDC", value: "P · V · p" },
      { label: "Viewport", value: "pixels ou rejeição" }
    ],
    method: [
      "Fixe o alvo e altere apenas o yaw da câmera.",
      "Compare NDC com a posição do marcador no viewport.",
      "Documente o ponto em que o alvo passa para trás da câmera."
    ],
    solution: {
      finding: "A view aplica o inverso da câmera e a projeção divide por w para produzir NDC.",
      explanation: "Quando clip.w ≤ 0, a entity está atrás do plano observável e não deve produzir coordenada de tela válida.",
      hardening: "Ferramentas de visualização precisam tratar w, clipping e limites do viewport antes de desenhar overlays."
    }
  },
  {
    id: "update",
    sequence: "05",
    category: "INPUT / TICK",
    title: "Função de update do player",
    objective: "Correlacione evento, vetor de intenção, velocity e write de posição dentro do mesmo tick.",
    context: "O input observer escuta somente o canvas do lab e registra eventos sintetizados pela própria página.",
    concept: "event sampling · estado por frame · causalidade",
    toolId: "input",
    toolLabel: "Sistema de entrada",
    evidence: [
      "Produzir um único evento W/A/S/D no canvas focado.",
      "Relacionar o vetor de input ao velocity calculado.",
      "Confirmar o write de posição com o mesmo identificador de tick."
    ],
    path: [
      { label: "Evento", value: "keydown / polling" },
      { label: "Intenção", value: "input vector" },
      { label: "Update", value: "velocity × dt" },
      { label: "Write", value: "position no tick" }
    ],
    method: [
      "Foque o canvas e gere um evento isolado, sem manter a tecla pressionada.",
      "Compare event frame, simulation tick e vetor normalizado.",
      "Explique por que uma mudança sem evento associado é evidência, não prova isolada."
    ],
    solution: {
      finding: "O fluxo observado é input → velocity → position dentro do mesmo tick.",
      explanation: "Uma mudança de posição sem evento correlacionado produz SuspiciousInput no modelo forte.",
      hardening: "Detecção robusta combina janela temporal, servidor autoritativo e tolerância de latência."
    }
  },
  {
    id: "ac",
    sequence: "06",
    category: "DETECÇÃO",
    title: "Por que o anti-cheat detectou",
    objective: "Compare os modelos naive e strong e explique o verdict usando somente a telemetria da engine fictícia.",
    context: "O exercício serve para projetar detecção no processo controlado do 0xLAB; não ensina evasão de produtos reais.",
    concept: "integridade · limite cinemático · explicabilidade",
    toolId: "anticheat",
    toolLabel: "Mini anti-cheat",
    evidence: [
      "Executar a alteração de health nos modos naive e strong.",
      "Executar o teleport controlado e comparar os verdicts.",
      "Relacionar vmax × dt à distância permitida no tick."
    ],
    path: [
      { label: "Estado", value: "health + position" },
      { label: "Telemetria", value: "input + dt" },
      { label: "Regra", value: "integrity / vmax" },
      { label: "Verdict", value: "explicação rastreável" }
    ],
    method: [
      "Crie uma baseline antes de qualquer mutação controlada.",
      "Repita a mesma ação em cada modo para isolar a regra diferente.",
      "Descreva o hit e o miss sem extrapolar além da simulação."
    ],
    solution: {
      finding: "O modo naive verifica apenas health; o strong também limita deslocamento por vmax × dt.",
      explanation: "Por isso o teleport passa no primeiro modelo e produz um verdict explicável no segundo.",
      hardening: "A correção é ampliar sinais e contexto no AC fictício, não criar técnicas de bypass."
    }
  },
  {
    id: "fp",
    sequence: "07",
    category: "QUALIDADE DE SINAL",
    title: "Reduza falsos positivos",
    objective: "Investigue um alerta ilegítimo e ajuste a interpretação temporal sem enfraquecer a regra defensiva.",
    context: "Falsos positivos são simulados variando dt e o step permitido no mesmo modelo determinístico.",
    concept: "calibração · tolerância · contexto temporal",
    toolId: "anticheat",
    toolLabel: "Mini anti-cheat",
    evidence: [
      "Gerar movimento WASD legal no modo strong.",
      "Comparar dt observado com o usado pela regra de velocidade.",
      "Identificar se vmax ou a janela temporal está desalinhada ao simulador."
    ],
    path: [
      { label: "Input legal", value: "WASD no canvas" },
      { label: "Timing", value: "frame dt" },
      { label: "Threshold", value: "vmax × dt" },
      { label: "Decisão", value: "alerta calibrado" }
    ],
    method: [
      "Colete mais de um tick antes de classificar o alerta.",
      "Compare o step da engine e a janela usada pelo detector.",
      "Ajuste a interpretação e confirme que a mutação ilegal ainda é detectada."
    ],
    solution: {
      finding: "dt subestimado ou vmax incompatível faz movimento legal exceder o threshold.",
      explanation: "A regra precisa usar o mesmo relógio/step da simulação e uma margem documentada.",
      hardening: "Calibre com traces controlados positivos e negativos e preserve testes contra regressão."
    }
  }
];
