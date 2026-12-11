import { selfRange } from "../../data/ActivityShapes";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The explosion is a save in a sphere centered on the creeper. The parser adds the charged increase
 * and the damage to objects as parts of the one save, so the save keeps the base damage and a copy
 * carries the charged damage. Damage to unattended objects is left in the description.
 */
export default class Destruction extends _MonsterFeatureSupport {

  get explosionSentence(): string {
    return this.sentences(this.text).find((sentence) => (/\bmust make a DC \d+ \w+ saving throw, taking\b/i).test(sentence)) ?? "";
  }

  get chargedSentence(): string {
    return this.sentences(this.text).find((sentence) => (/\bIncrease this damage by\b[^.]*\bcharged\b/i).test(sentence)) ?? "";
  }

  get radius(): string | null {
    return (/\b(\d+)-foot-radius sphere centered on itself\b/i).exec(this.text)?.[1] ?? null;
  }

  get base(): I5eDamagePart[] {
    return this.damageTokens(this.explosionSentence).map((token) => token.part);
  }

  get area(): { target: I5eActivityTarget; range: I5eActivityRange } | null {
    const radius = this.radius;
    if (!radius) return null;
    return {
      target: _MonsterFeatureSupport.targetWith({ type: "creature", count: "" }, { type: "sphere", size: radius }),
      range: selfRange(),
    };
  }

  override get activity(): IDDBActivityData | null {
    const area = this.area;
    if (this.base.length === 0 || !area) return null;
    return {
      name: "Explode",
      removeDamageParts: true,
      damageParts: this.base,
      activationCondition: "At the start of its turn while hissing, with a Humanoid within 10 feet",
      data: area,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    // "Increase this damage by 7 (2d6)" names no type: it is the explosion's
    const dice = (/\bIncrease this damage by \d+ \((\d+d\d+)\)/i).exec(this.chargedSentence)?.[1];
    const type = this.damageTokens(this.explosionSentence)[0]?.type;
    const area = this.area;
    if (this.base.length === 0 || !dice || !type || !area) return [];
    const charged = [this.damage(dice, type)];
    return [{
      duplicate: true,
      id: "ddbCreeperCharge",
      overrides: {
        name: "Explode (Charged)",
        removeDamageParts: true,
        damageParts: [...this.base, ...charged],
        data: area,
      },
    }];
  }

}
