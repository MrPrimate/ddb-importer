import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, weaponRange } from "./_ItemActivities";

/**
 * Skymetal Staff (Dungeons of Drakkenheim): once on your turn, a creature hit by a melee attack
 * with it can be forced to make a DC 13 Intelligence save: on a failure it takes an extra 3d6
 * psychic, can't take reactions until the start of your next turn, and on its next turn can take
 * only one of an action, a bonus action or movement.
 */
export default class SkymetalStaff extends WeaponProperties {

  static DISRUPT = "Psychic Disruption";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.data.type !== "weapon") return [];
    return [
      itemProperty(SkymetalStaff.DISRUPT, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["int"], formula: "13" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["psychic"] })],
        onSave: "none",
        condition: "Once on your turn, when you hit a creature with a melee attack using this weapon",
        range: weaponRange(this),
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  // the parse gives the staff's attack DDB's 1-turn duration
  override get activity(): IDDBActivityData {
    return { ...super.activity, data: { duration: { value: "", units: "inst", special: "", override: true } } };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Psychic Disruption",
        activityMatch: SkymetalStaff.DISRUPT,
        midiChanges: [DDBEnricherData.ChangeHelper.midiNoReactionsChange()],
        ac5eChanges: [DDBEnricherData.ChangeHelper.ac5eNoReactionsChange()],
        options: {
          transfer: false,
          expiry: "sourceStart",
          description: "Can't take reactions until the start of the staff wielder's next turn. On its next turn, it can take an action, a bonus action or move, but only one of the three.",
        },
      },
    ];
  }

}
