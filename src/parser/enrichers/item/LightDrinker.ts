import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Light Drinker, in the Player Pack (150, 2014 rules) and the Campaign Guide (208, 2024 rules): +2 and
 * cold damage, darkvision 60 feet (DDB's; seeing in magical darkness has no dnd5e sense of its own). A
 * bonus action makes the sword emit magical darkness with dim light beyond it, a darkness source on
 * the token: 15 feet and 15 more at will in the Player Pack, 20 and 20 more for 1 minute once per
 * Short or Long Rest in the Campaign Guide. The token light draws only the darkness; the dim band
 * stays in the description. An action grows or shrinks both by 5 feet (10 to 30 feet each), edited
 * on the applied effect by hand, since it overrides the token's own light.
 */
export default class LightDrinker extends DDBEnricherData {

  static EMIT = "Emit Darkness";

  get radius(): number {
    return this.is2014 ? 15 : 20;
  }

  // the parse gives the sword's attack the darkness's duration
  override get activity(): IDDBActivityData {
    return {
      primaryOnly: true,
      data: { duration: instantDuration() },
    };
  }

  // the Campaign Guide's Emit Darkness has its own use, kept spent through a re-import
  override get override(): IDDBOverrideData {
    return this.is2014 ? {} : { retainActivityUseSpent: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      this.is2014
        ? itemFeature(LightDrinker.EMIT, {
          activationType: "bonus",
          condition: "Only an antimagic field suppresses the darkness; delete the effect to end it",
          effects: true,
        })
        : itemFeature(LightDrinker.EMIT, {
          activationType: "bonus",
          period: "sr",
          duration: activityDuration({ units: "minute", value: "1" }),
          effects: true,
        }),
      itemFeature("Resize the Darkness", {
        activationType: "action",
        condition: "While the darkness is active: expand or reduce both its darkness and its dim light by 5 feet, to between 10 and 30 feet each (edit the Light Drinker: Darkness effect's light radii)",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Light Drinker: Darkness",
        activityMatch: LightDrinker.EMIT,
        options: {
          transfer: false,
          durationSeconds: this.is2014 ? null : 60,
          description: `The sword emits magical darkness in a ${this.radius}-foot radius and dim light for an additional ${this.radius} feet (the dim band is not drawn).`,
        },
        tokenChanges: [
          helper.overrideChange("true", 20, "token.light.negative"),
          // a darkness source takes the larger of bright and dim as its radius, so the dim band beyond
          // it cannot be drawn by the same light
          helper.overrideChange(`${this.radius}`, 20, "token.light.bright"),
          helper.overrideChange(`${this.radius}`, 20, "token.light.dim"),
        ],
      },
    ];
  }

}
