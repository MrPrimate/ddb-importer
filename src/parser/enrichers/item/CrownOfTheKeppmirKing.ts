import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityRoll, activityTransform, permanentDuration, transformProfile, transformSettings } from "../data/ActivityShapes";

/**
 * Crown of the Keppmir King (Grim Hollow Campaign Guide): Resistance to Cold damage, and your
 * Constitution is 20 unless it is already higher (an upgrade, where DDB's modifier would override
 * a higher score). Curse: after 2d10 days you turn into a keppmir, a transform with a blank profile
 * (the keppmir is a Grim Hollow creature outside the SRD) for the GM to point at its stat block.
 */
export default class CrownOfTheKeppmirKing extends DDBEnricherData {

  static CURSE = "Keppmir Curse";

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.TRANSFORM;
  }

  override get activity(): IDDBActivityData {
    return {
      name: CrownOfTheKeppmirKing.CURSE,
      activationType: "special",
      activationCondition: "While cursed, after the rolled 2d10 days: you turn into a keppmir",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      noConsumeTargets: true,
      data: {
        duration: permanentDuration(),
        transform: activityTransform({ customize: true, mode: "" }),
        settings: transformSettings({
          effects: ["origin", "otherOrigin"],
          keep: ["bio"],
          preset: "",
          transformTokens: true,
        }),
        profiles: [transformProfile({
          cr: "",
          minLevel: null,
          maxLevel: null,
          movement: [],
          name: "Keppmir",
          sizes: [],
          types: [],
          uuid: "",
        })],
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Curse Onset", {
        condition: "Attuning to the crown curses you: roll the days until you turn into a keppmir",
        roll: activityRoll({ formula: "2d10", name: "Days" }),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      options: { transfer: true, description: "Resistance to Cold damage, you can breathe underwater, and your Constitution is 20 unless it is 20 or higher without the crown." },
      changes: [
        helper.damageResistanceChange("cold"),
        helper.upgradeChange("20", 3, "system.abilities.con.value"),
      ],
    }];
  }

}
