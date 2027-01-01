/**
 * Technique ID → display-name resolution for match-statistics views.
 *
 * **Korean**: 기술 ID 표시 이름 변환
 *
 * Match statistics store executed technique IDs (from engine resolution).
 * The end screen and career history show readable Korean/English names;
 * data without a catalog entry (e.g. authored-test fixtures and legacy
 * fixtures that already contain names) is passed through unchanged.
 *
 * @module components/screens/endscreen/techniqueLabels
 * @category End Screen Utilities
 * @korean 기술표시
 */

import { getTechniqueById as getAuthoredTechniqueById } from "@/data/techniques";
import { KoreanTechniquesSystem } from "@/systems/trigram/KoreanTechniques";

/**
 * Resolve a technique ID to a readable name.
 *
 * Falls back to the raw value when the ID is unknown, so fixtures and
 * hand-written labels continue to display verbatim.
 */
export function resolveTechniqueLabel(idOrName: string): string {
  const korean = KoreanTechniquesSystem.getTechniqueById(idOrName);
  if (korean) {
    return korean.koreanName ?? korean.name.korean;
  }

  const authored = getAuthoredTechniqueById(idOrName);
  if (authored) {
    return authored.name.korean;
  }

  return idOrName;
}
