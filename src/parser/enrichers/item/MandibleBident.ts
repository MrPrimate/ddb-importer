import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivityId, itemCheck, itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Mandible Bident (The Griffon's Saddlebag: Book Two): once on each of your turns, a melee hit on a
 * Medium or smaller creature can force a DC 13 Strength or Dexterity save (its choice): grappled by
 * you on a failure (Mandible Grip). An action and a DC 13 Strength check free a creature (Pry Free).
 * While it holds a creature, any attack of the Attack action can instead deal 1d8 bludgeoning to it
 * automatically (Clamp Down).
 */
export default class MandibleBident extends WeaponProperties {

  static GRIP = "Mandible Grip";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const instant = { duration: instantDuration() } as Partial<I5eActivity>;
    return [
      itemProperty(MandibleBident.GRIP, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str", "dex"], formula: "13" },
        condition: "Once on each of your turns, you hit a Medium or smaller creature with a melee attack with the bident (the creature picks the ability)",
        range: { value: null, units: "spec", special: "The creature hit" },
        data: { duration: { value: "", units: "spec", special: "Until it escapes or you release it, let go of the weapon or are incapacitated", override: true } },
      }),
      itemCheck("Pry Free", {
        ability: "str",
        dc: "13",
        condition: "A creature frees itself or another creature within its reach from the bident's grapple on a success",
      }),
      itemProperty("Clamp Down", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["bludgeoning"] })],
        condition: "In place of an attack with the bident as part of the Attack action, while it grapples a creature: the damage hits automatically. The bident can't attack another target while it grapples",
        range: { value: null, units: "spec", special: "The creature the bident grapples" },
        noeffect: true,
        data: instant,
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    const check = this.data.system?.activities?.[itemActivityId("Pry Free")] as I5eActivity | undefined;
    // otherwise the check would take the thrown trident's range
    if (check) foundry.utils.setProperty(check, "range", { value: null, units: "spec", special: "The grappled creature, or a creature within reach of it", override: true });
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Mandible Bident: Grappled",
        activityMatch: MandibleBident.GRIP,
        statuses: ["Grappled"],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Grappled and held in place by the bident. A creature can use its action to make a DC 13 Strength check, freeing itself or another creature within its reach on a success.",
        },
      },
    ];
  }

}
