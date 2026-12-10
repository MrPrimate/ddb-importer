import DDBEnricherData from "../data/DDBEnricherData";
import { activityRoll } from "../data/ActivityShapes";

/**
 * The orbs of shielding (Wayfinder's Guide to Eberron / Eberron: Rising from the Last War): a
 * spellcasting focus that, while held, lets you use your reaction when you take damage of its types
 * to reduce that damage by 1d4 (a roll to subtract by hand). The Wayfinder's thunder orb instead
 * gives +1 to saves against spells dealing thunder damage, an AC5e save bonus (DDB's restricted
 * modifier emits nothing).
 */
export default class OrbOfShielding extends DDBEnricherData {

  get damageTypes(): string[] {
    const name = this.ddbName;
    const inner = (/\(([^)]+)\)/).exec(name)?.[1] ?? "";
    return inner.toLowerCase().split(/\s+and\s+/).filter((type) => type);
  }

  /** the Wayfinder's printing of the thunder orb, a save bonus rather than a reaction */
  get isSaveBonus(): boolean {
    const text = ((this.ddbParser as { ddbDefinition?: { description?: string } } | undefined)?.ddbDefinition?.description ?? "");
    return (/bonus to (?:any )?saving throws/i).test(text);
  }

  override get activity(): IDDBActivityData | null {
    if (this.isSaveBonus) return { noTemplate: true };
    // the unsuffixed root names no type and keeps DDB's activity
    if (this.damageTypes.length === 0) return null;
    const types = this.damageTypes.join(" or ");
    return {
      name: "Reduce Damage",
      activationType: "reaction",
      activationCondition: `While holding the orb, when you take ${types} damage: subtract the roll from that damage (to a minimum of 0)`,
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      noConsumeTargets: true,
      data: { roll: activityRoll({ formula: "1d4", name: "Damage Reduction" }) },
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isSaveBonus) return [];
    const types = this.damageTypes;
    return [{
      name: "Orb of Shielding",
      ac5eOnly: true,
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: `+1 bonus to saving throws against spells that deal ${types.join(" or ")} damage.`,
      },
      ac5eChanges: [
        DDBEnricherData.ChangeHelper.ac5eChange(
          `bonus=1; isSpell && ${JSON.stringify(types).replaceAll("\"", "'")}.some((type) => damageTypes[type])`,
          20,
          "flags.automated-conditions-5e.save.bonus",
        ),
      ],
    }];
  }

}
