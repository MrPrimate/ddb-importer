import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges, itemProperty, itemUses, optinSaveAdvantage } from "./_ItemActivities";
import { activityDuration, damagePatch, instantDuration, specialDuration, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Carrion Shroud (The Griffon's Saddlebag: Book Two): while worn, +2 Constitution (to 20) and
 * poison resistance (DDB's), and Advantage on saves against disease and poison (an AC5e opt-in, or a
 * disabled effect without AC5e). Once per dusk a bonus action turns it into vulture wings for 1
 * minute: a 60-foot flying speed (DDB's, moved off the always-on effect) and an extra 1d6 necrotic
 * on melee weapon hits against a creature missing any hit points. Its curse forces a DC 13 Wisdom
 * save when you drop a creature within 5 feet to 0 hit points, or you spend the rest of your turn
 * feasting.
 */
export default class CarrionShroud extends DDBEnricherData {

  static WINGS = "Vulture Wings";
  static FEAST = "Curse: Urge to Feast";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: CarrionShroud.WINGS,
      activationType: "bonus",
      activationCondition: "Speak the command word: the cloak becomes a pair of sickly vulture wings",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      noTemplate: true,
      rangeSelf: true,
      targetType: "self",
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Carrion Strike", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["necrotic"] })],
        condition: "While the cloak is transformed, when you hit a creature that's missing any of its hit points with a melee weapon attack; roll it as a critical hit when the hit was one",
        range: specialRange("The creature you hit with a melee weapon attack"),
        noeffect: true,
        // the cloak is no weapon, but these are a hit's extra dice
        data: { duration: instantDuration(), damage: damagePatch({ critical: true }) } as Partial<I5eActivity>,
      }),
      itemProperty(CarrionShroud.FEAST, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], dc: "13" },
        condition: "While cursed, when you reduce a creature within 5 feet of you to 0 hit points (a construct, ooze, plant or undead is an automatic success). Repeat the save at the start of each of your following turns, ending the urge on a success",
        selfTarget: true,
        data: { duration: specialDuration("Until a repeated save succeeds") },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Carrion Shroud: Vulture Wings",
        activityMatch: CarrionShroud.WINGS,
        changes: [DDBEnricherData.ChangeHelper.upgradeChange("60", 20, "system.attributes.movement.speeds.fly")],
        options: {
          transfer: false,
          description: "A flying speed of 60 feet. When you hit a creature that's missing any of its hit points with a melee weapon attack, it takes an extra 1d6 necrotic damage.",
        },
      },
      {
        name: "Carrion Shroud: Feasting",
        activityMatch: CarrionShroud.FEAST,
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Overcome with the urge to feast on the creature, you sacrifice any movement, action or bonus action you had left this turn. Repeat the save at the start of each of your turns, ending the urge on a success.",
        },
      },
      ...optinSaveAdvantage(
        "Carrion Shroud: Resilience",
        "Saving throw against disease or poison",
        "You have Advantage on saving throws against disease and poison.",
      ),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "1", [{ period: "dusk", type: "recoverAll" }]),
      func: ({ enricher }) => {
        dropAutoChanges(enricher.data, ["system.attributes.movement.speeds.fly"]);
      },
    };
  }

}
