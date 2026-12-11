import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemProperty, optinSaveAdvantage } from "./_ItemActivities";
import { activityDuration, instantDuration, specialRange } from "../data/ActivityShapes";

/**
 * Mage Eater Scythe (The Griffon's Saddlebag: Book Two): DDB's +2 glaive. Advantage on saves against
 * spells and other magical effects while holding it (an opt-in). A hit can spend 2 to 4 Hit Dice for
 * 1d6 necrotic each (Devour), or d10s against a creature that cast a spell since the end of your last
 * turn, which also loses that many spell slot levels, highest first (Devour Magic). An action and 5
 * Hit Dice raise a barrier for up to 1 minute of concentration (Spell Barrier).
 */
export default class MageEaterScythe extends WeaponProperties {

  static BARRIER = "Spell Barrier";

  /** One extra damage activity spending 2 Hit Dice, and one more (and one more die) per scaling step. */
  static devour(name: string, denomination: number, condition: string): IDDBAdditionalActivity {
    const activity = itemProperty(name, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination, types: ["necrotic"], scalingMode: "whole", scalingNumber: 1 })],
      condition,
      range: specialRange("The creature hit"),
      noeffect: true,
      data: { duration: instantDuration() },
    });
    foundry.utils.mergeObject(activity.overrides as object, {
      noConsumeTargets: false,
      additionalConsumptionTargets: [{ type: "hitDice", target: "smallest", value: "2", scaling: { mode: "amount", formula: "1" } }],
      // 2 Hit Dice, up to 4
      addConsumptionScalingMax: "3",
    });
    return activity;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const barrier = itemFeature(MageEaterScythe.BARRIER, {
      activationType: "action",
      condition: "While holding the scythe: you can't be affected or detected by spells of 5th level or lower unless you choose to be, and friendly creatures within 10 feet of you have Advantage on saving throws against spells and other magical effects. It ends early if you drop or stow the scythe",
      duration: activityDuration({ units: "minute", value: "1", concentration: true }),
      effects: true,
    });
    foundry.utils.mergeObject(barrier.overrides as object, {
      noConsumeTargets: false,
      additionalConsumptionTargets: [{ type: "hitDice", target: "smallest", value: "5", scaling: { mode: "", formula: "" } }],
    });
    return [
      MageEaterScythe.devour("Devour", 6, "You hit a creature with the scythe: spend 2 to 4 Hit Dice (1d6 necrotic each)"),
      MageEaterScythe.devour("Devour Magic", 10, "You hit a creature that has cast a spell since the end of your last turn: spend 2 to 4 Hit Dice (1d10 necrotic each). It also loses spell slot levels equal to the Hit Dice spent, taken from its highest slot (4th at most) down"),
      barrier,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...optinSaveAdvantage(
        "Mage Eater Scythe: Magic Resistance",
        "Saving throw against a spell or other magical effect",
        "While holding the scythe, you have Advantage on saving throws against spells and other magical effects.",
      ),
      {
        name: "Mage Eater Scythe: Spell Barrier",
        activityMatch: MageEaterScythe.BARRIER,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "radius=10; allies; optin; name=Spell Barrier; description=Saving throw against a spell or other magical effect",
            20,
            "flags.automated-conditions-5e.aura.save.advantage",
          ),
        ],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "You can't be affected or detected by spells of 5th level or lower unless you choose to be. Friendly creatures within 10 feet of you have Advantage on saving throws against spells and other magical effects.",
        },
      },
    ];
  }

}
