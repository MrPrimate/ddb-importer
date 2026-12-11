import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemHeal, itemProperty } from "./_ItemActivities";
import { upsetStomachEffect, upsetStomachSave } from "./_Sugarbomb";
import { activityDuration, activityRoll, instantDuration, specialRange } from "../data/ActivityShapes";

/**
 * Frefil's Jolly Oozebean Sugarbombs (The Griffon's Saddlebag: Book One): opening a pack rolls 4d8 for
 * its four beans' colors (Open a Pack). A Bonus Action eats one for a 1-minute effect by color (Eat an
 * Oozebean, one effect per color to apply): white breathes underwater, black resists Acid and eats
 * inedible organic matter, blue deals 1d8 Acid damage to grapplers (Acid Grip), gray has Advantage
 * against Charmed and Frightened, gold climbs at its Speed, red gains 1d8 + 4 Temporary Hit Points (Red
 * Oozebean), green resists Poison with Advantage to end Grappled and Restrained, and yellow resists
 * Lightning and is immune to magic missile. Eating one under another sugarbomb risks Upset Stomach.
 */
export default class FrefilsJollyOozebeanSugarbombs extends DDBEnricherData {

  static EAT = "Eat an Oozebean";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: FrefilsJollyOozebeanSugarbombs.EAT,
      activationType: "bonus",
      activationCondition: "Eat an oozebean and apply its color's effect",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: { duration: activityDuration({ units: "minute", value: "1" }) } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Open a Pack", {
        activationType: "special",
        condition: "Roll once per bean in the pack: 1 white, 2 black, 3 blue, 4 gray, 5 gold, 6 red, 7 green, 8 yellow",
        roll: activityRoll({ formula: "4d8", name: "Bean Colors" }),
      }),
      itemHeal("Red Oozebean", DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, bonus: "4", types: ["temphp"] }), {
        activationType: "bonus",
        condition: "Eat a red oozebean",
        selfTarget: true,
        data: { duration: instantDuration() },
      }),
      itemProperty("Acid Grip", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "Under a blue oozebean: you successfully grapple a creature, or it successfully grapples you",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "acid" })],
        range: specialRange("The grappling or grappled creature"),
        noeffect: true,
        data: { duration: instantDuration() },
      }),
      upsetStomachSave(),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const bean = (color: string, description: string, changes: IActiveEffectChangeData[] = []): IDDBEffectHint => ({
      name: `Oozebean: ${color}`,
      activityMatch: FrefilsJollyOozebeanSugarbombs.EAT,
      changes,
      // the eater's own data (the Gold bean's walking speed): DAE's legacy application mode would take the user's
      data: { flags: { dae: { applicationMode: "dnd5e" } } },
      options: { transfer: false, durationSeconds: 60, description },
    });
    return [
      bean("White", "You can breathe underwater."),
      bean("Black", "Resistance to Acid damage; you can safely eat otherwise inedible and nonpoisonous organic materials.", [helper.damageResistanceChange("acid")]),
      bean("Blue", "Whenever you grapple a creature or it grapples you, it takes 1d8 Acid damage."),
      bean("Gray", "Advantage on saving throws to avoid or end the Charmed and Frightened conditions."),
      bean("Gold", "A Climb Speed equal to your Speed.", [helper.upgradeChange("@attributes.movement.speeds.walk", 20, "system.attributes.movement.speeds.climb")]),
      bean("Green", "Resistance to Poison damage and Advantage on ability checks to end the Grappled and Restrained conditions.", [helper.damageResistanceChange("poison")]),
      bean("Yellow", "Resistance to Lightning damage and Immunity to damage from the magic missile spell.", [helper.damageResistanceChange("lightning")]),
      upsetStomachEffect("Oozebean"),
    ];
  }

}
