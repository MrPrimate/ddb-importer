import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemHeal, itemProperty } from "./_ItemActivities";

/**
 * Hatred, the Wrathful Edge (The Griffon's Saddlebag: Book Two): a +3 sentient greataxe (DDB's)
 * whose hits deal an extra 2d6 fire or lightning damage, picked when the damage is rolled (one part
 * with both types, replacing DDB's two restricted attacks). Reducing a living creature to 0 hit
 * points grants temporary hit points equal to that extra damage (enter it as the situational bonus).
 * A barbarian's first rage after a rest deals 4d6 fire or lightning damage to up to six creatures
 * within 10 feet (once a short rest), and while raging, a creature that touches or hits you within
 * 5 feet takes 1d6. Fire immunity and the languages are DDB's effect; walking on molten rock is text.
 */
export default class HatredTheWrathfulEdge extends DDBEnricherData {

  static TYPES = ["fire", "lightning"];

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: {
          includeBase: true,
          parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: HatredTheWrathfulEdge.TYPES })],
        },
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal("Wrathful Vigor", DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["temphp"] }), {
        activationType: "special",
        condition: "When you reduce a living creature to 0 hit points with the axe: enter the fire or lightning damage that attack dealt as the situational bonus",
        selfTarget: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } } as Partial<I5eActivity>,
      }),
      itemProperty("Explosive Rage", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "Barbarian only: the first time you enter a rage after finishing a short or long rest, up to 6 creatures of your choice within 10 feet of you take the damage (choose fire or lightning)",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: HatredTheWrathfulEdge.TYPES })],
        targetCount: "6",
        range: { value: "10", units: "ft" },
        uses: { max: "1", period: "sr" },
        data: { duration: { value: "", units: "inst", special: "", override: true } } as Partial<I5eActivity>,
      }),
      itemActivity("Raging Retribution", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationCondition: "While raging: a creature that touches you or hits you with a melee attack while within 5 feet of you takes the damage (choose fire or lightning)",
        targetType: "creature",
        targetCount: "1",
        data: {
          damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: HatredTheWrathfulEdge.TYPES })] },
          range: { value: "5", units: "ft", special: "", override: true },
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }),
    ];
  }

}
