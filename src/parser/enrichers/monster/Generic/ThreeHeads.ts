import { CONDITIONS } from "../../../../config/dictionary/actor/conditions";
import DDBEnricherData from "../../data/DDBEnricherData";
import _SaveAdvantageVsCondition from "./_SaveAdvantageVsCondition";

/**
 * Three Heads: "advantage on Wisdom (Perception) checks and on saving throws to avoid or end the
 * Blinded, Charmed, Deafened, Frightened, Stunned, or Unconscious conditions", or, on an ettin,
 * "on Constitution saving throws made to maintain concentration on spells". Unlike Two Heads the
 * conditions differ between stat blocks, so they are read from the text. The extra reactions, the
 * wakeful head and the zmey's severed heads are left to the GM; a trait with no roll of its own
 * builds no activity (the zmey's "takes 40 damage or more" is not damage it deals).
 */
export default class ThreeHeads extends _SaveAdvantageVsCondition {

  get text(): string {
    return (this.ddbParser?.strippedHtml ?? "").replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
  }

  /** The sentence (or clause) granting save advantage against conditions. */
  get conditionClause(): string {
    return (/\bsaving throws (?:to avoid or end|against(?: being)?)\b[^.]*/i).exec(this.text)?.[0] ?? "";
  }

  override get saveAdvantageStatuses(): string[] {
    const clause = this.conditionClause;
    if (!clause) return [];
    return CONDITIONS
      .filter((condition) => condition.levelId === null && condition.foundry !== "exhaustion")
      .filter((condition) => new RegExp(`\\b${condition.label}\\b`, "i").test(clause))
      .map((condition) => condition.foundry);
  }

  override async cleanup(): Promise<void> {
    // "Whenever the zmey takes 40 damage or more in a single turn, one of its heads is severed": a
    // threshold, which the parser reads as a flat damage roll
    const threshold = (/\btakes (\d+) damage or more\b/i).exec(this.text)?.[1];
    if (!threshold) return;
    const activities = this.document.system.activities as Record<string, IActivityData>;
    for (const [id, activity] of Object.entries(activities)) {
      if (activity.type !== "damage" || !("damage" in activity) || !activity.damage) continue;
      const parts = activity.damage.parts ?? [];
      // the threshold has no damage type; a typed part of the same amount is real damage
      const kept = parts.filter((part) => part.denomination || [...(part.types ?? [])].length > 0
        || `${part.bonus ?? ""}`.trim() !== threshold);
      if (kept.length === 0) delete activities[id];
      else activity.damage.parts = kept;
    }
  }

  override get effects(): IDDBEffectHint[] {
    const C = DDBEnricherData.ChangeHelper;
    const changes = [
      ...((/\bWisdom \(Perception\) checks\b/i).test(this.text) ? [C.advantageSkillChange("prc")] : []),
      ...((/\bsaving throws made to maintain concentration\b/i).test(this.text)
        ? [C.concentrationRollModeChange(C.ADVANTAGE)]
        : []),
    ];
    // the condition saves need AC5e's riderStatuses (base class); Perception and concentration are
    // plain roll modes, so they are a separate effect that needs no module
    return [
      ...super.effects,
      ...(changes.length > 0
        ? [{
          name: `${this.name}: Senses`,
          options: {
            transfer: true,
            description: `<p>${this.text}</p>`,
          },
          changes,
        }]
        : []),
    ];
  }

}
