import DDBEnricherData from "../data/DDBEnricherData";
import { limitedUses, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Minotaur's Map (Frontiers of Eberron: Quickstone): speaking its command word in its city adds
 * twice your Proficiency Bonus to Wisdom (Survival) checks to navigate or track through the city
 * for 1 hour, after which the map crumbles. One use; the bonus is an AC5e opt-in on Survival, and
 * without AC5e it is on every Survival check for the hour.
 */
export default class MinotaursMap extends DDBEnricherData {

  static READ = "Speak the Command Word";

  override get activity(): IDDBActivityData {
    return {
      name: MinotaursMap.READ,
      addItemConsume: true,
      targetType: "self",
      activationCondition: "While in the city the map was made for. The map crumbles to dust after the hour",
      overrideActivation: true,
      data: {
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
          override: true,
        }),
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return { uses: limitedUses({ max: "1", autoDestroy: false }), retainUseSpent: true };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Minotaur's Map";
    const options = { transfer: false, durationSeconds: 3600, description: "Add twice your Proficiency Bonus to Wisdom (Survival) checks made to navigate or track a creature through the city." };
    return [
      {
        name,
        activityMatch: MinotaursMap.READ,
        ac5eOnly: true,
        options,
        ac5eChanges: [
          helper.ac5eChange(`bonus=2 * @prof; optin; skill.sur; name=${name}; description=A Survival check to navigate or track a creature through the city`, 20, "flags.automated-conditions-5e.skill.bonus"),
        ],
      },
      {
        name,
        activityMatch: MinotaursMap.READ,
        ac5eNever: true,
        options,
        changes: [helper.unsignedAddChange("2 * @prof", 20, "system.skills.sur.roll.bonus")],
      },
    ];
  }

}
