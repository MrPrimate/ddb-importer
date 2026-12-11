import DDBEnricherData from "../data/DDBEnricherData";
import {
  itemCast,
  itemCheck,
  itemFeature,
  itemUses,
  setItemCastDetails,
  shippedItemSpellNames,
} from "./_ItemActivities";
import { actionActivation, activityRange, activityRoll, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Magnificent Pocket Vanity (The Griffon's Saddlebag: Book Two): makeup for 3 uses that never come
 * back. An action and a use apply it to yourself or a willing creature within reach, as disguise self
 * (a cast on a touched creature), the appearance rolled on a d6 table (Random Appearance). Disguise
 * self has no save: its DC 13 is the Investigation check to see through it, which the linked spell
 * takes from the caster, so the vanity carries its own check.
 */
export default class MagnificentPocketVanity extends DDBEnricherData {

  static SPELL = "Disguise Self";

  static CONDITION = "Apply the makeup to yourself or a willing creature within reach: roll its Random Appearance. It can change the creature's apparent height by up to 5 feet, though not its size. A creature inspecting the disguise uses See Through the Disguise (DC 13), not the spell's check";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...(shippedItemSpellNames(this).includes(MagnificentPocketVanity.SPELL) ? [] : [itemCast(MagnificentPocketVanity.SPELL, { charges: 1 })]),
      itemFeature("Random Appearance", {
        condition: "Roll on the vanity's table when you apply the makeup",
        roll: activityRoll({ formula: "1d6", name: "Random Appearance" }),
      }),
      itemCheck("See Through the Disguise", {
        ability: "int",
        skill: "inv",
        dc: "13",
        activationType: "special",
        condition: "A creature uses its action to inspect the disguised creature: on a success it discerns the disguise",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3");
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      [MagnificentPocketVanity.SPELL]: {
        activation: actionActivation(MagnificentPocketVanity.CONDITION),
        range: activityRange({ units: "touch", value: "" }),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "You or a willing creature within reach",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
          prompt: false,
        }),
      },
    });
  }
}
