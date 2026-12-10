import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Ring of Healer's Heroism (The Griffon's Saddlebag: Book Two): when you use an action to restore hit
 * points to another creature, you gain temporary hit points equal to your spellcasting modifier and are
 * immune to being frightened until the end of your next turn (Heroic Infusion), in place of DDB's
 * always-on immunity and utility.
 */
export default class RingOfHealersHeroism extends DDBEnricherData {

  static INFUSION = "Heroic Infusion";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal(RingOfHealersHeroism.INFUSION, DDBEnricherData.basicDamagePart({ customFormula: "@attributes.spell.mod", types: ["temphp"] }), {
        activationType: "special",
        condition: "When you use an action to restore hit points to a creature other than yourself",
        selfTarget: true,
        noeffect: false,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Ring of Healer's Heroism: Heroism",
        activityMatch: RingOfHealersHeroism.INFUSION,
        changes: [DDBEnricherData.ChangeHelper.addChange("frightened", 20, "system.traits.ci.value")],
        options: { transfer: false, expiry: "sourceEnd", description: "Immune to being frightened until the end of your next turn." },
      },
    ];
  }

}
