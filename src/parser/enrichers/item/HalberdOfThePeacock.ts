import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, offMidiHitPath, setItemCastDetails } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Halberd of the Peacock (The Griffon's Saddlebag: Book One): a +1 halberd (DDB's) with 5 charges, 1d4
 * + 1 back at dawn, casting DDB's spells (save DC 15). Curse: you keep it within reach and have
 * Disadvantage on attack rolls with other weapons (text); reducing a creature to 0 Hit Points with it
 * forces a DC 12 Wisdom save or you admire yourself until the start of your next turn, losing your
 * movement, actions, Bonus Actions and Reactions and failing Dexterity saves (Admire Yourself).
 */
export default class HalberdOfThePeacock extends WeaponProperties {

  static ADMIRE = "Admire Yourself";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [offMidiHitPath(itemProperty(HalberdOfThePeacock.ADMIRE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      condition: "Cursed by the halberd: you reduce a creature to 0 Hit Points with it",
      save: { ability: ["wis"], formula: "12" },
      selfTarget: true,
      data: { duration: instantDuration() },
    }))];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [{
      name: "Halberd of the Peacock: Admiring",
      activityMatch: HalberdOfThePeacock.ADMIRE,
      options: {
        transfer: false,
        expiry: "targetStart",
        durationSeconds: 6,
        description: "Compelled to admire yourself in the mirror until the start of your next turn: you lose any remaining movement, actions, Bonus Actions and Reactions, and automatically fail Dexterity saving throws.",
      },
    }];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, Object.fromEntries(["Disguise Self", "Alter Self", "Mirror Image", "Shatter"].map((spell) => [spell, { dc: 15 }])));
  }

}
