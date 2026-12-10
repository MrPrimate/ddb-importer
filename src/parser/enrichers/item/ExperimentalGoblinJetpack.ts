import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges } from "./_ItemActivities";
import { activityDuration, selfRange } from "../data/ActivityShapes";

/**
 * Experimental Goblin Jetpack (World of Warcraft): firing up the jets is a Magic action giving a Fly
 * Speed of 60 feet for 1 hour or until ended as another Magic action, so DDB's always-on Fly Speed
 * moves onto an effect the activity applies. Once the jets stop they can't be used again for 1d12
 * hours: the one use is restored by hand.
 */
export default class ExperimentalGoblinJetpack extends DDBEnricherData {

  static JETS = "Fire Up the Jets";

  override get activity(): IDDBActivityData {
    return {
      name: ExperimentalGoblinJetpack.JETS,
      activationType: "action",
      activationCondition: "End the effect early as another Magic action. When the jets stop, they can't be used again for 1d12 hours",
      overrideActivation: true,
      targetType: "self",
      data: {
        range: selfRange(),
        duration: activityDuration({ units: "hour", value: "1" }),
        roll: { prompt: false, visible: true, formula: "1d12", name: "Hours Until the Jets Work Again" },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Experimental Goblin Jetpack: Jets",
        activityMatch: ExperimentalGoblinJetpack.JETS,
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("60", 20, "system.attributes.movement.speeds.fly"),
        ],
        options: { transfer: false, description: "A Fly Speed of 60 feet. If you are aloft when the jets become inactive, you fall." },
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
