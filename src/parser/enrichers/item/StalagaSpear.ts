import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemProperty, offMidiHitPath } from "./_ItemActivities";
import { activityTemplate, feetRange } from "../data/ActivityShapes";

/**
 * Stalaga Spear (The Griffon's Saddlebag: Book One): a +1 spear with 4 charges, 1d4 back at dawn (DDB's).
 * Within 5 feet of unworked stone or earth, a Magic action and a charge plunge it into the surface to
 * erupt as a spike from another surface within 60 feet: a 5-foot-wide, 10-foot Line, DC 16 Dexterity
 * save, 4d6 Piercing and a 5-foot push on a failure, half on a success (Stone Spike, in place of DDB's
 * unnamed save). A Bonus Action recalls it to your hand (Recall the Spear).
 */
export default class StalagaSpear extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      offMidiHitPath(itemProperty("Stone Spike", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        charges: "1",
        condition: "Within 5 feet of unworked stone or earth, plunge the spear into it: a stone spike erupts from a stone or earthen surface you can see within 60 feet. A creature that fails is pushed up to 5 feet away from the spike",
        save: { ability: ["dex"], dc: "16" },
        onSave: "half",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["piercing"] })],
        template: activityTemplate({ type: "line", size: "10", width: "5" }),
        range: feetRange("60"),
        noeffect: true,
      })),
      offMidiHitPath(itemFeature("Recall the Spear", {
        activationType: "bonus",
        condition: "Within 60 feet of the stone spike and 5 feet of unworked stone or earth, speak the command word: the spike crumbles and the spear reemerges into your open hand (or at your feet)",
      })),
    ];
  }

}
