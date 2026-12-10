import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import { couatlFlight, dropCouatlAutoFlight } from "./_CouatlFlight";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Couatl Herald's Fang (The Griffon's Saddlebag: Book One), the root and each blade (the name hint): a +1
 * weapon (DDB's bonus) attuned by a good creature. A 20 on the d20 for an attack roll deals an extra
 * 2d6 poison and calls for a DC 15 Constitution save: on a failure the target is Incapacitated with a
 * Speed of 0 until it takes damage or another creature shakes it awake (Couatl Venom). Flight of the
 * Couatls: a disabled effect to enable with three such items attuned.
 */
export default class CouatlHeraldsFang extends WeaponProperties {

  static VENOM = "Couatl Venom";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [itemProperty(CouatlHeraldsFang.VENOM, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      save: { ability: ["con"], formula: "15" },
      damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, type: "poison" })],
      onSave: "full",
      condition: "You roll a 20 on the d20 for an attack roll with the blade: the extra damage lands either way",
      range: { value: null, units: "spec", special: "The target you hit" },
      data: {
        duration: specialDuration("Until it takes damage or is shaken out of its stupor"),
        midiProperties: { otherActivityCompatible: false },
      },
    })];
  }

  override get effects(): IDDBEffectHint[] {
    // the root carries the flight too, like every herald's item
    if (this.stopDefaultActivity) return [couatlFlight()];
    return [
      {
        name: "Couatl Herald's Fang: Stupor",
        activityMatch: CouatlHeraldsFang.VENOM,
        statuses: ["Incapacitated"],
        changes: DDBEnricherData.ChangeHelper.speedCapChanges(0),
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Incapacitated with a Speed of 0 until it takes any damage or someone else uses an action to shake it out of its stupor.",
        },
      },
      couatlFlight(),
    ];
  }

  override get override(): IDDBOverrideData {
    return { func: ({ enricher }) => dropCouatlAutoFlight(enricher.data) };
  }

}
