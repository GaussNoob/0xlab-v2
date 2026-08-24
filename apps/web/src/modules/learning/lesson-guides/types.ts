export interface GuideCode {
  readonly language: string;
  readonly filename: string;
  readonly source: string;
  readonly explanation: string;
}

export interface GuideStep {
  readonly title: string;
  readonly detail: string;
}

export interface TopicStudio {
  readonly minimal: GuideCode;
  readonly commented?: GuideCode;
  readonly applied: GuideCode;
  readonly wrong?: GuideCode;
  readonly corrected?: GuideCode;
  readonly mistakeTitle?: string;
  readonly mistakeCause?: string;
}

export interface ModuleGuide {
  readonly thesis: string;
  readonly context: readonly [string, string];
  readonly flow: readonly string[];
  readonly topicNotes: Readonly<Record<string, string>>;
  readonly code: GuideCode;
  readonly mechanics: readonly GuideStep[];
  readonly invariants: readonly string[];
  readonly pitfalls: readonly GuideStep[];
  readonly practice: {
    readonly prompt: string;
    readonly tasks: readonly string[];
    readonly evidence: string;
  };
  readonly examplesByTopic?: Readonly<Record<string, TopicStudio>>;
}

export type GuideMap = Readonly<Record<string, ModuleGuide>>;

export function guide(value: ModuleGuide): ModuleGuide {
  return value;
}

export function snippet(language: string, filename: string, source: string, explanation: string): GuideCode {
  return { language, filename, source, explanation };
}

export function cSnippet(filename: string, source: string, explanation: string): GuideCode {
  return snippet("c", filename, source, explanation);
}

export function cppSnippet(filename: string, source: string, explanation: string): GuideCode {
  return snippet("cpp", filename, source, explanation);
}

export function asmSnippet(filename: string, source: string, explanation: string): GuideCode {
  return snippet("asm", filename, source, explanation);
}

export function studio(
  minimal: GuideCode,
  applied: GuideCode,
  mistake?: {
    readonly title: string;
    readonly cause: string;
    readonly wrong: GuideCode;
    readonly corrected: GuideCode;
  },
  commented?: GuideCode
): TopicStudio {
  return {
    minimal,
    applied,
    ...(commented ? { commented } : {}),
    ...(mistake
      ? {
          wrong: mistake.wrong,
          corrected: mistake.corrected,
          mistakeTitle: mistake.title,
          mistakeCause: mistake.cause
        }
      : {})
  };
}
