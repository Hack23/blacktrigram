/**
 * Utility functions for Pain and Consciousness management in combat.
 * 
 * **Korean**: 고통 의식 관리 유틸리티
 * 
 * Provides the vital-point classification helpers CombatSystem uses to
 * detect head-trauma hits and extract the struck point's category.
 * (Status/recovery display helpers that had no production callers were
 * removed; pain and consciousness themselves live in PainResponseSystem
 * and ConsciousnessSystem.)
 * 
 * @module systems/combat/painConsciousnessUtils
 * @category Combat System
 */

import { VitalPointCategory } from "@/types";
import { CombatResult } from "./types";

/**
 * Determines if a combat result should trigger head trauma.
 * 
 * Head trauma occurs for:
 * - Neurological vital point hits
 * - Vascular hits to head region
 * - High damage hits (>25) that could cause concussion
 * - Critical hits to upper body
 * 
 * @param result - Combat result to check
 * @param category - Vital point category if known
 * @returns True if result should cause head trauma
 * 
 * @korean 두부외상확인
 */
export function isHeadTraumaHit(
  result: CombatResult,
  category?: VitalPointCategory
): boolean {
  // Neurological hits often target head
  if (category === VitalPointCategory.NEUROLOGICAL) {
    return true;
  }
  
  // Vascular hits to head region
  if (category === VitalPointCategory.VASCULAR && result.damage > 15) {
    return true;
  }
  
  // High damage hits that could concuss
  if (result.damage > 25) {
    return true;
  }
  
  // Critical hits to vital points
  if (result.isCritical && result.vitalPointHit) {
    return true;
  }
  
  return false;
}

/**
 * Extracts vital point category from combat result.
 * 
 * Uses heuristics to determine category from effect sources and hit data.
 * 
 * @param result - Combat result
 * @returns Vital point category if determinable
 * 
 * @korean 급소분류추출
 */
export function extractVitalPointCategory(result: CombatResult): VitalPointCategory | undefined {
  if (!result.vitalPointHit || !result.effects || result.effects.length === 0) {
    return undefined;
  }
  
  const effect = result.effects[0];
  if (!effect.source) {
    return undefined;
  }
  
  const source = effect.source.toLowerCase();
  
  // Map source strings to categories
  if (source.includes('neuro') || source.includes('nerve')) {
    return VitalPointCategory.NEUROLOGICAL;
  }
  if (source.includes('vascular') || source.includes('blood') || source.includes('artery')) {
    return VitalPointCategory.VASCULAR;
  }
  if (source.includes('respiratory') || source.includes('breath') || source.includes('lung')) {
    return VitalPointCategory.RESPIRATORY;
  }
  if (source.includes('skeletal') || source.includes('bone')) {
    return VitalPointCategory.SKELETAL;
  }
  if (source.includes('muscular') || source.includes('muscle')) {
    return VitalPointCategory.MUSCULAR;
  }
  if (source.includes('organ') || source.includes('visceral')) {
    return VitalPointCategory.ORGAN;
  }
  if (source.includes('joint')) {
    return VitalPointCategory.JOINT;
  }
  
  return undefined;
}
