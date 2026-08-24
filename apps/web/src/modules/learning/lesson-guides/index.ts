import { assemblyGuides } from "./assembly-guides";
import { cGuides } from "./c-guides";
import { coreGuides } from "./core-guides";
import { cppGuides } from "./cpp-guides";
import { graphicsGuides } from "./graphics-guides";
import { memoryNetworkGuides } from "./memory-network-guides";
import { reverseSecurityGuides } from "./reverse-security-guides";
import { reverseMalwareGuides } from "./reverse-malware-guides";
import { gameSecurityGuides } from "./game-security-guides";
import { securityAnalysisGuides } from "./security-analysis-guides";
import { securityResearchGuides } from "./security-research-guides";
import { systemsAdvancedGuides } from "./systems-advanced-guides";
import type { GuideMap, ModuleGuide } from "./types";
import { windowsGuides } from "./windows-guides";
import { windowsInternalsAdvancedGuides } from "./windows-internals-advanced-guides";

export type { GuideCode, GuideStep, ModuleGuide, TopicStudio } from "./types";
export { asmSnippet, cSnippet, cppSnippet, snippet, studio } from "./types";

export const lessonGuides: GuideMap = {
  ...coreGuides,
  ...cGuides,
  ...cppGuides,
  ...memoryNetworkGuides,
  ...systemsAdvancedGuides,
  ...reverseSecurityGuides,
  ...reverseMalwareGuides,
  ...assemblyGuides,
  ...windowsGuides,
  ...windowsInternalsAdvancedGuides,
  ...graphicsGuides,
  ...securityResearchGuides,
  ...securityAnalysisGuides,
  ...gameSecurityGuides
};

export function getModuleGuide(moduleId: string): ModuleGuide | undefined {
  return lessonGuides[moduleId];
}
