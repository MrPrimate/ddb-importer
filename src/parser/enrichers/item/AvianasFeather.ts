import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges } from "./_ItemActivities";
import { activityDuration, selfRange } from "../data/ActivityShapes";

/**
 * Aviana's Feather (World of Warcraft): the wings are sprouted as a Magic action and last until ended
 * as another Magic action or until Attunement ends, so DDB's always-on Fly Speed moves onto an effect
 * the activity applies. Opportunity Attacks against you as you fly out of reach have Disadvantage,
 * and a fall is slowed to 60 feet per round: described.
 */
export default class AvianasFeather extends DDBEnricherData {

  static WINGS = "Sprout Wings";

  override get activity(): IDDBActivityData {
    return {
      name: AvianasFeather.WINGS,
      activationType: "action",
      activationCondition: "Sprout a pair of glowing, golden wings from your back; end them early as another Magic action",
      overrideActivation: true,
      targetType: "self",
      data: {
        range: selfRange(),
        duration: activityDuration({ units: "perm", special: "Until you end it as a Magic action or your Attunement ends" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Aviana's Feather: Golden Wings",
        activityMatch: AvianasFeather.WINGS,
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("80", 20, "system.attributes.movement.speeds.fly"),
        ],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "A Fly Speed of 80 feet. A creature that makes an Opportunity Attack against you when you fly out of its reach has Disadvantage on the attack roll. If you fall while you have the wings, you descend 60 feet per round. If you are aloft when the wings disappear, you fall.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        dropAutoChanges(enricher.data, ["system.attributes.movement.speeds.fly"]);
        // the Fly Speed was the modifier effect's only change
        enricher.data.effects = (enricher.data.effects ?? []).filter((effect: I5eEffectData) => effect.name !== enricher.data.name
          || ((foundry.utils.getProperty(effect, "system.changes") as unknown[] | undefined)?.length ?? 0) > 0);
      },
    };
  }

}
