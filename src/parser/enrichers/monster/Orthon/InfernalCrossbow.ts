import { applyNativeExpiry } from "../../effects/EffectExpiryHelpers";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The crossbow's hit adds one of a list of bolt effects, each its own activity. The parser also
 * folds the options' damage, area and daily use into the attack itself, so the attack is put back
 * to its own hit, and each "(1/Day)" option gets a daily use of its own rather than one shared by
 * the whole item. A daily option that damages its target and then calls for a save from an area
 * around it gets that damage as a separate single-target activity.
 */
export default class InfernalCrossbow extends _MonsterFeatureSupport {

  /**
   * Daily options whose damage lands on the bolt's target alone before a save that the area around
   * it also makes, e.g. "2. Blindness (1/Day). The target takes 5 (1d10) radiant damage. In addition,
   * the target and all other creatures within 20 feet of it must ...".
   */
  get #areaOptionDamage(): { name: string; sentence: string }[] {
    return [
      ...this.text.matchAll(
        /\b\d+\. ([^.]+?) \(1\/Day\)\.\s*(The target takes \d+ \(\d+d\d+\) \w+ damage)\.\s*[^.]*\bwithin \d+ feet of it\b/gi,
      ),
    ].map((match) => ({ name: match[1].trim(), sentence: match[2] }));
  }

  override get keepParsedActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!(/\bplus one of the following effects\b/i).test(this.text)) return [];
    return this.#areaOptionDamage.flatMap((option, index) => {
      const damageParts = this.damageTokens(option.sentence).map((token) => token.part);
      if (damageParts.length === 0) return [];
      return [
        this.extra(`${option.name} Damage`, `ddbOrthonBoltDm${index + 1}`, "damage", {
          generateDamage: true,
          damageParts,
          activationOverride: { type: "special", value: null, condition: `The ${option.name} bolt hits` },
        }),
      ];
    });
  }

  /** "N. Name (1/Day). The target takes 5 (1d10) radiant damage" deals that damage before any save. */
  #damagesBeforeSave(name: string): boolean {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`${escaped}\\.\\s*The target takes \\d+ \\(\\d+d\\d+\\)`, "i").test(this.text);
  }

  override async cleanup(): Promise<void> {
    if (!(/\bplus one of the following effects\b/i).test(this.text)) return;
    const attack = this.activities.find((activity) => activity.type === "attack");
    const daily = this.activities.filter((activity) => (/\(1\/Day\)/i).test(activity.name ?? ""));
    if (!attack || daily.length === 0) return;
    attack.damage = { ...attack.damage, includeBase: true, parts: [] };
    attack.target = _MonsterFeatureSupport.targetWith({ type: "creature", count: "1" });
    attack.consumption = { targets: [], scaling: { allowed: false, max: "" }, spellSlot: false };
    // the display profile of an area the attack does not place
    attack.behaviors = [];
    const areaOptions = this.#areaOptionDamage.map((option) => option.name);
    for (const option of daily) {
      option.uses = { spent: 0, max: "1", recovery: [{ period: "day", type: "recoverAll", formula: "" }] };
      option.consumption = { ...option.consumption, targets: [{ type: "activityUses", target: "", value: "1", scaling: {} }], spellSlot: false };
      if (!option.damage) continue;
      if (areaOptions.some((name) => (option.name ?? "").includes(`${name} (1/Day)`))) {
        // the area's save carries no damage: the target's share is the separate damage activity
        option.damage = { ...option.damage, parts: [] };
      } else if (this.#damagesBeforeSave(option.name ?? "")) {
        // the bolt's target takes the damage whatever the save; the save decides only the condition
        option.damage = { ...option.damage, onSave: "full" };
      }
    }
    this.document.system.uses = { ...this.document.system.uses, spent: 0, max: "", recovery: [] };
    // the blindness ends with the orthon's next turn, not the hour another bolt lasts
    if ((/\bblinded until the end of the [^.]*?['’]s next turn\b/i).test(this.text)) {
      const effects: I5eEffectData[] = this.document.effects ?? [];
      const blinded = effects.find((effect) => (effect.statuses ?? []).includes("blinded"));
      if (blinded) applyNativeExpiry(blinded, "sourceEnd");
    }
  }

}
