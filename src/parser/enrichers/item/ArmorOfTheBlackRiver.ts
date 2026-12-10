import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges, itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Armor of the Black River (Book of Ebon Tides), every armor record: once per dawn, an action gives
 * you and up to ten creatures you touch a ghostly form for 10 minutes (or until you take the armor
 * off), with a flying speed of 200 feet and no actions but movement. DDB's modifier made the fly
 * speed permanent, so it moves into the applied form. The planar road with the Styx boots stays in
 * the description.
 */
export default class ArmorOfTheBlackRiver extends DDBEnricherData {

  static FORM = "Ghostly Form";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: ArmorOfTheBlackRiver.FORM,
      activationType: "action",
      activationCondition: "You and up to ten creatures you touch",
      overrideActivation: true,
      // a character import has no parsed pool, so the parse adds no use to spend
      addItemConsume: true,
      targetType: "creature",
      targetCount: 11,
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        duration: activityDuration({ units: "minute", value: "10" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Armor of the Black River: Ghostly Form",
        activityMatch: ArmorOfTheBlackRiver.FORM,
        options: {
          transfer: false,
          durationSeconds: 600,
          description: "A flying speed of 200 feet; you can take no actions other than movement. Ends after 10 minutes or when the armor's wearer takes it off.",
        },
        changes: [DDBEnricherData.ChangeHelper.upgradeChange("200", 20, "system.attributes.movement.speeds.fly")],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      // DDB sends the item no limited use, so on a character import this is its only use
      ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]),
      func: ({ enricher }) => {
        dropAutoChanges(enricher.data, ["system.attributes.movement.speeds.fly"]);
        // the fly speed was DDB's only change on the armor
        enricher.data.effects = (enricher.data.effects ?? []).filter((effect: I5eEffectData) => effect.name !== enricher.data.name
          || ((foundry.utils.getProperty(effect, "system.changes") as unknown[] | undefined) ?? []).length > 0);
      },
    };
  }

}
