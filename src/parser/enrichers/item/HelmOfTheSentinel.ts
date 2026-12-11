import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastDetails } from "./_ItemActivities";
import { actionActivation, activityRange, bonusActivation, specialDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Helm of the Sentinel (Exploring Eberron): DDB's 3 charges (all back at dawn) stand. Counterspell
 * Ward, a Magic action and a charge, sets a ward on you until the next dawn; the next time an
 * unfriendly creature you can see within 60 feet casts a spell that targets you or forces you to
 * save, the ward's counterspell takes effect as if cast with your reaction, Wisdom its spellcasting
 * ability, and the ward ends (the trigger, a Counterspell cast kept out of the spellbook, spends
 * nothing more). Protection from
 * energy is a Magic action and shield of faith a Bonus Action, a charge each, cast on yourself.
 * DDB's parse placed a 60-foot area for the ward.
 */
export default class HelmOfTheSentinel extends DDBEnricherData {

  static WARD = "Counterspell Ward";

  static TRIGGER = "Counterspell Ward: Trigger";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: HelmOfTheSentinel.WARD,
      activationType: "action",
      activationCondition: "Establish a defensive ward with a contingent counterspell",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("Until the counterspell takes effect or the next dawn"),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const counterspell = itemCast("Counterspell");
    // the ward's result, not a spell the helm offers on its own
    foundry.utils.setProperty(counterspell, "init.name", HelmOfTheSentinel.TRIGGER);
    foundry.utils.setProperty(counterspell, "build.spellOverride.spellbook", false);
    foundry.utils.setProperty(counterspell, "overrides.data.activation", {
      type: "reaction",
      value: 1,
      condition: "Only while the ward is set: an unfriendly creature you can see within 60 feet casts a spell that targets you or forces you to make a saving throw. It takes effect whether or not you want it to; then remove the ward's effect",
      override: true,
    });
    return [counterspell];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: HelmOfTheSentinel.WARD,
      activityMatch: HelmOfTheSentinel.WARD,
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "A contingent counterspell (Wisdom as the spellcasting ability) takes effect the next time an unfriendly creature you can see within 60 feet of you casts a spell that targets you or forces you to make a saving throw. The ward then ends, or at the next dawn.",
      },
    }];
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastDetails(data, {
      "Protection from Energy": {
        activation: actionActivation("Cast on yourself"),
        range: activityRange({ units: "self", value: "" }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
        }),
      },
      "Shield of Faith": {
        activation: bonusActivation("Cast on yourself"),
        range: activityRange({ units: "self", value: "" }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
        }),
      },
    });
    for (const activity of Object.values(data.system?.activities ?? {})) {
      // by the trigger's name: itemCastSpellName derives the spell from the activity name
      if (activity.type === "cast" && activity.name === HelmOfTheSentinel.TRIGGER) {
        foundry.utils.setProperty(activity, "spell.ability", "wis");
      }
    }
  }

}
