import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Crystal Blade (Fizban's Treasury of Dragons), each sword record: an extra 1d8 radiant on a hit
 * (DDB's modifier, on the attack), 3 charges regaining 1d3 at dawn (DDB's uses). A charge after a
 * hit on a creature regains hit points equal to the extra radiant dealt (0 plus that amount as the
 * situational bonus). As a bonus action it sheds bright light 30 feet and dim 30 beyond, or dim light
 * 10 feet, or neither: Shine offers the two light effects.
 */
export default class CrystalBlade extends DDBEnricherData {

  /** DDB's family root is typed ammunition with no charges; the exact enricher key reaches it too. */
  get isSword(): boolean {
    return this.data.type === "weapon";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isSword) return [];
    const heal = itemProperty("Crystal Vitality", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
      condition: "After you hit a creature: regain hit points equal to the extra radiant damage dealt (enter it as the situational bonus)",
      selfTarget: true,
      charges: "1",
      noeffect: true,
      data: { duration: instantDuration() },
    });
    // a heal has no damage; itemProperty always sets one
    delete (heal.overrides?.data as Record<string, unknown> | undefined)?.damage;
    return [
      {
        ...heal,
        build: {
          ...heal.build,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["healing"] }),
        },
      },
      itemFeature("Shine", {
        activationType: "bonus",
        condition: "Apply bright or dim light; remove the light you have to switch or douse it",
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isSword) return [];
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Crystal Blade: Bright Light",
        activityMatch: "Shine",
        options: { transfer: false, durationSeconds: null, expiry: null, description: "The blade sheds bright light in a 30-foot radius and dim light for an additional 30 feet." },
        tokenChanges: [
          helper.upgradeChange(30, 20, "token.light.bright"),
          helper.upgradeChange(60, 20, "token.light.dim"),
        ],
      },
      {
        name: "Crystal Blade: Dim Light",
        activityMatch: "Shine",
        options: { transfer: false, durationSeconds: null, expiry: null, description: "The blade sheds dim light in a 10-foot radius." },
        tokenChanges: [
          helper.upgradeChange(10, 20, "token.light.dim"),
        ],
      },
    ];
  }

}
