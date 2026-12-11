import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemFeature, itemProperty } from "./_ItemActivities";
import { instantDuration, limitedUses } from "../data/ActivityShapes";

/**
 * Nether Scroll of Azumar (Candlekeep Mysteries): not consumed. After 30 days of study, a DC 25
 * Intelligence (Arcana) check: on a failure 16d10 psychic damage (try again after another 30 days);
 * on a success +2 Intelligence to a maximum of 22 and Advantage on saves against spells and magical
 * effects (midi magic resistance, AC5e), applied to you once rather than while you carry the scroll
 * as DDB's modifiers had it. The stone golem that appears is the DM's to run.
 */
export default class NetherScrollOfAzumar extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const check = itemCheck("Understand the Scroll", {
      ability: "int",
      skill: "arc",
      dc: "25",
      activationType: "day",
      condition: "After 30 days of concentrated study, at least 8 hours a day",
      self: true,
    });
    return [
      {
        ...check,
        build: { ...check.build, activationOverride: { ...check.build?.activationOverride, value: 30 } },
      },
      itemProperty("Failed Check", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "On a failed check; you can try again after another 30 days of study",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 16, denomination: 10, types: ["psychic"] })],
        selfTarget: true,
        noeffect: true,
        data: { duration: instantDuration() },
      }),
      itemFeature("Gain Benefits", {
        condition: "On a successful check; the scroll can increase your Intelligence only once",
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Nether Scroll of Azumar: Benefits",
        activityMatch: "Gain Benefits",
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Your Intelligence increases by 2, to a maximum of 22, and you have Advantage on saving throws against spells and other magical effects.",
        },
        changes: [
          // an upgrade: a character import already raises the maximum to 22 from DDB's modifier for a
          // carried scroll, and an actor with no stored maximum would read 2 from an add
          helper.upgradeChange("22", 3, "system.abilities.int.max"),
          // before an item that sets the score (priority 3), which then applies to the raised score
          helper.clampedAddChange(2, 22, 1, "system.abilities.int.value"),
        ],
        midiChanges: [
          helper.customChange("1", 20, "flags.midi-qol.magicResistance.all"),
        ],
        ac5eChanges: [
          helper.ac5eChange("isSpell || isMagical", 20, "flags.automated-conditions-5e.save.advantage"),
        ],
      },
    ];
  }

  /** Studying the scroll never uses it up. */
  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({ max: "", autoDestroy: false }),
    };
  }

}
