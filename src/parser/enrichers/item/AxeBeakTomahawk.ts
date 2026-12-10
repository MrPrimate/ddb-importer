import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Axe Beak Tomahawk (The Griffon's Saddlebag: Book One): a handaxe whose first hit each turn on a
 * creature with a Fly Speed forces a DC 13 Strength save (Ground the Flier); each failure cuts its
 * Fly Speed by 15 feet for 1 minute, stacking.
 */
export default class AxeBeakTomahawk extends WeaponProperties {

  static GROUND = "Ground the Flier";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const ground = itemProperty(AxeBeakTomahawk.GROUND, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      save: { ability: ["str"], formula: "13" },
      condition: "The first time on each of your turns you hit a creature that has a Fly Speed with the axe",
      range: { value: null, units: "spec", special: "The creature you hit" },
      noeffect: false,
      data: { duration: activityDuration({ units: "minute", value: "1" }) },
    });
    // it follows only some hits; midi would otherwise roll it on every one
    foundry.utils.setProperty(ground, "overrides.data.midiProperties", { otherActivityCompatible: false });
    return [ground];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [{
      name: "Axe Beak Tomahawk: Grounded",
      activityMatch: AxeBeakTomahawk.GROUND,
      changes: [DDBEnricherData.ChangeHelper.addChange("-15", 20, "system.attributes.movement.speeds.fly")],
      daeStackable: "multi",
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "Fly Speed reduced by 15 feet for 1 minute; each failed save reduces it again. Applying it again from the chat card only restarts this effect, so for each further failed save duplicate it first, then apply the new failure from the chat card: one copy restarts its minute and the other runs out on its own.",
      },
    }];
  }

}
