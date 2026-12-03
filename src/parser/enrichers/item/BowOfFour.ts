import DDBEnricherData from "../data/DDBEnricherData";
import { noExtraAttackDamage } from "./_ItemActivities";

/**
 * Bow of Four, in the Player Pack (150, 2014 rules) and the Campaign Guide (208, 2024 rules): while
 * holding it you summon an arrow of one of four elements, which dissolves unless fired within a minute.
 * The arrow deals its element's damage in place of the bow's: 2d8 when summoned with no action in the
 * Player Pack, 4d8 (only the damage listed) when summoned as a Bonus Action in the Campaign Guide. The
 * parse put all four on one attack, plus an untyped d8, so the bow keeps a plain attack and each arrow
 * is its own attack. The bow keeps its ammunition property for ordinary arrows; each summoned arrow's
 * attack starts with no ammunition picked.
 */
export default class BowOfFour extends DDBEnricherData {

  static ARROWS: [string, string][] = [["Air", "lightning"], ["Earth", "bludgeoning"], ["Fire", "fire"], ["Water", "cold"]];

  arrowData(element: string, damageType: string): IDDBActivityData {
    const summon = this.is2014 ? "(no action)" : "as a Bonus Action";
    return {
      name: `Arrow of ${element}`,
      activationCondition: `Summon an arrow of ${element.toLowerCase()} ${summon} and fire it within 1 minute, before it dissolves (choose no ammunition)`,
      data: {
        damage: {
          includeBase: false,
          parts: [DDBEnricherData.basicDamagePart({ number: this.is2014 ? 2 : 4, denomination: 8, types: [damageType] })],
        },
        duration: { value: "", units: "inst", special: "", override: true },
        // the arrows exist only through the bow's magic
        visibility: { requireMagic: true },
      },
    };
  }

  override get activity(): IDDBActivityData {
    const plain = noExtraAttackDamage();
    // the parse gives the bow's own attack the arrows' summoning duration
    return { ...plain, data: { ...plain.data, duration: { value: "", units: "inst", special: "", override: true } } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return BowOfFour.ARROWS.map(([element, damageType]) => ({
      duplicate: true,
      overrides: this.arrowData(element, damageType),
    }));
  }

  override async cleanup(): Promise<void> {
    // dnd5e picks an attack's ammunition from the last choice made for that activity, else the first
    // stack it can use, so a summoned arrow starts with none
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    const arrows = BowOfFour.ARROWS.map(([element]) => `Arrow of ${element}`);
    for (const [id, activity] of Object.entries(activities)) {
      if (arrows.includes(activity.name ?? "")) foundry.utils.setProperty(this.data, `flags.dnd5e.last.${id}.ammunition`, "");
    }
  }

}
