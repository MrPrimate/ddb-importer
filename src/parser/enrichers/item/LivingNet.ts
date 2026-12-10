import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Living Net (Grim Hollow Campaign Guide): used as a normal Net, which in the 2024 rules replaces an
 * attack with a Dexterity save (DC 8 + Dexterity modifier + Proficiency Bonus, dnd5e's "dex"
 * calculation) by a creature within 15 feet, Restrained on a failure (a Huge or larger target
 * succeeds). Escaping takes a DC 15 Strength (Athletics) check (DDB's Escape Check). The net (AC 15,
 * 15 HP) repairs itself 1 minute after it is destroyed, and is not spent when thrown.
 */
export default class LivingNet extends DDBEnricherData {

  static THROW = "Throw Net";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: LivingNet.THROW,
      primaryOnly: true,
      noConsumeTargets: true,
      noTemplate: true,
      activationCondition: "In place of one attack of the Attack action. A Huge or larger target succeeds automatically",
      data: {
        range: { value: "15", units: "ft", special: "", override: true },
        target: {
          override: true,
          prompt: true,
          affects: { count: "1", type: "creature", choice: false, special: "You can see" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
        save: { ability: ["dex"], dc: { calculation: "dex", formula: "" } },
        duration: { value: "", units: "spec", special: "Until it escapes or the net is destroyed (AC 15, 15 HP)", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Living Net",
      statuses: ["Restrained"],
      activityMatch: LivingNet.THROW,
      options: {
        transfer: false,
        durationSeconds: null,
        description: "You are &Reference[Restrained] by a Living Net until you or a creature within 5 feet escapes with a DC 15 Strength (Athletics) check as an action, or the net is destroyed (AC 15; 15 HP).",
      },
    }];
  }

  override async cleanup(): Promise<void> {
    for (const activity of Object.values(this.data.system.activities ?? {}) as I5eActivity[]) {
      if (activity.type !== "check") continue;
      foundry.utils.setProperty(activity, "check", { ability: "str", associated: ["ath"], dc: { calculation: "", formula: "15" } });
      // DDB reads the net's 1-minute repair as the escape's duration
      foundry.utils.setProperty(activity, "duration", instantDuration());
    }
  }

}
