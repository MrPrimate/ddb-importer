import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, offMidiHitPath } from "./_ItemActivities";
import { activityTemplate, selfRange } from "../data/ActivityShapes";

const CONDITION = "Speak the command word to destroy one nonmagical arrow nocked in the bow (removed by hand)";

/**
 * Splintershot (The Griffon's Saddlebag: Book One): a shortbow. A Magic action destroys a nocked
 * nonmagical arrow, spraying shrapnel in a 15-foot cone: a DC 15 Dexterity save or 2d6 Piercing damage,
 * 3d6 within 5 feet of you (Splintering Shards and Splintering Shards: Point Blank, in place of DDB's
 * save rolling both).
 */
export default class Splintershot extends WeaponProperties {

  static shards(name: string, dice: number, who: string): IDDBAdditionalActivity {
    return offMidiHitPath(itemProperty(name, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      activationType: "action",
      condition: `${CONDITION}. ${who}`,
      save: { ability: ["dex"], dc: "15" },
      damageParts: [DDBEnricherData.basicDamagePart({ number: dice, denomination: 6, types: ["piercing"] })],
      onSave: "none",
      template: activityTemplate({ type: "cone", size: "15" }),
      range: selfRange(),
      noeffect: true,
    }));
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      Splintershot.shards("Splintering Shards", 2, "Creatures more than 5 feet from you"),
      Splintershot.shards("Splintering Shards: Point Blank", 3, "Creatures within 5 feet of you"),
    ];
  }

}
