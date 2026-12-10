import DDBEnricherData from "../data/DDBEnricherData";
import { feetRange } from "../data/ActivityShapes";

/**
 * Flammable Tincture, in the Player Pack (150, 2014 rules) and the Campaign Guide (208, 2024 rules):
 * hurled up to 30 feet (the parse read touch), a DC 10 Dexterity save or the target is covered and
 * vulnerable to fire for 1 minute, which overrides any resistance or immunity to fire it has. DDB
 * files the Campaign Guide's copy as a wondrous item rather than a potion, so it has no use to spend.
 */
export default class FlammableTincture extends DDBEnricherData {

  static HURL = "Hurl the Tincture";

  override get activity(): IDDBActivityData {
    return {
      name: FlammableTincture.HURL,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      data: {
        range: feetRange("30"),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Flammable Tincture: Covered",
        activityMatch: FlammableTincture.HURL,
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Covered in flammable tincture: vulnerable to fire damage for 1 minute, overriding any resistance or immunity to fire.",
        },
        changes: [
          helper.damageVulnerabilityChange("fire"),
          // after the actor's own and its items' resistances and immunities
          helper.subtractChange("fire", 50, "system.traits.dr.value"),
          helper.subtractChange("fire", 50, "system.traits.di.value"),
        ],
      },
    ];
  }

}
