import DDBEnricherData from "../data/DDBEnricherData";
import { escalatingCurseMax, escalatingCurseSave, itemFeature, itemUses, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { actionActivation, activityDuration, feetRange } from "../data/ActivityShapes";

/**
 * Toy Riverboat (The Crooked Moon Part One).
 *
 * - Passengers: a Magic action shrinking you and up to twelve willing Medium or smaller creatures
 *   within 30 feet to Tiny size aboard, travelling up to 12 hours a day.
 * - Unearthly Passenger: DDB's Arcane Eye cast, with the boat as its sensor, moving only on water.
 * - Haunting Curse: a Charisma save for each creature leaving the boat, its DC starting at 0 and
 *   rising by 2 after your own save, at most once per Long Rest. The item's uses count the rises:
 *   the save spends nothing, and Haunting Curse: Raise the DC spends one. Cursed creatures have
 *   Disadvantage on Wisdom and Charisma checks, and on saves to avoid the Frightened condition (an
 *   AC5e flag against an activity applying it); saves to end it are by hand.
 */
export default class ToyRiverboat extends DDBEnricherData {

  static CURSE = "Haunting Curse";

  static PASSENGERS = "Passengers";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(ToyRiverboat.PASSENGERS, {
        activationType: "action",
        condition: "You and up to twelve other willing Medium or smaller creatures you can see within 30 feet shrink to Tiny size aboard the riverboat, with up to 300 pounds of gear each. It moves over liquids at 3 miles per hour, up to 12 hours a day; a passenger that leaves returns to normal size",
        targetCreature: true,
        targetCount: "13",
        range: feetRange("30"),
        duration: activityDuration({ units: "hour", value: "12" }),
        effects: true,
      }),
      escalatingCurseSave(ToyRiverboat.CURSE, {
        ability: "cha",
        step: 2,
        itemCounter: true,
        selfTarget: false,
        condition: "Each creature that leaves the riverboat. After your own save, use Haunting Curse: Raise the DC",
        range: { value: null, units: "spec", special: "The creature leaving the riverboat" },
      }),
      itemFeature(`${ToyRiverboat.CURSE}: Raise the DC`, {
        condition: "After you make the Haunting Curse save, if the DC has not risen since your last Long Rest: it rises by 2",
        charges: "1",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Riverboat Passenger",
        activityMatch: ToyRiverboat.PASSENGERS,
        options: {
          transfer: false,
          durationSeconds: 12 * 3600,
          description: "Tiny while aboard the riverboat; you return to your normal size when you leave it.",
        },
        changes: [helper.overrideChange("tiny", 30, "system.traits.size")],
      },
      {
        name: ToyRiverboat.CURSE,
        activityMatch: ToyRiverboat.CURSE,
        statuses: ["Cursed"],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Disadvantage on Wisdom and Charisma ability checks and on saving throws to avoid or end the Frightened condition.",
        },
        changes: [
          helper.disadvantageAbilityCheckChange("wis"),
          helper.disadvantageAbilityCheckChange("cha"),
        ],
        ac5eChanges: [
          helper.ac5eChange("riderStatuses.frightened", 20, "flags.automated-conditions-5e.save.disadvantage"),
        ],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return { ...itemUses(this, escalatingCurseMax(2)), retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: ["Arcane Eye"] });
    setItemCastDetails(this.data, {
      "Arcane Eye": { activation: actionActivation("Release the riverboat onto water: it is the spell's sensor and only moves on water") },
    });
  }

}
