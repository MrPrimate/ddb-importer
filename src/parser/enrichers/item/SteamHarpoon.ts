import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivityId } from "./_ItemActivities";
import { actionActivation, attackPatch, damagePatch, instantDuration, rangePatch } from "../data/ActivityShapes";

/**
 * Steam Harpoon (The Griffon's Saddlebag: Book Two), a +1 spear (DDB's). Once on each of your turns
 * when you attack with it, you can instead fire its head at a target within 20 feet, a ranged attack
 * using your Dexterity (Harpoon Shot); on a hit the target makes a DC 15 Strength save or is pulled up
 * to 15 feet toward you, a Huge or larger one succeeding automatically (Harpoon Pull, DDB's save). The
 * head reels back after the attack.
 */
export default class SteamHarpoon extends DDBEnricherData {

  static SHOT = "Harpoon Shot";

  /** DDB's parsed saves and checks stay beside the activities this adds. */
  override get keepParsedActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [{
      init: { name: SteamHarpoon.SHOT, type: DDBEnricherData.ACTIVITY_TYPES.ATTACK, id: itemActivityId(SteamHarpoon.SHOT) },
      build: {
        generateAttack: true,
        generateDamage: true,
        generateActivation: true,
        generateConsumption: false,
        includeBaseDamage: true,
        activationOverride: actionActivation("Once on each of your turns, in place of one attack with the spear: the head is fired on its chain and reels back after the attack"),
        noeffect: true,
      },
      overrides: {
        noConsumeTargets: true,
        noeffect: true,
        allowCritical: true,
        data: {
          attack: attackPatch({ ability: "dex", type: "ranged", classification: "weapon" }),
          damage: damagePatch({ includeBase: true, parts: [] }),
          range: rangePatch({ override: true, value: "20", units: "ft", special: "" }),
          duration: instantDuration(),
        },
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type !== "save") continue;
          activity.name = "Harpoon Pull";
          foundry.utils.setProperty(activity, "activation", { type: "special", value: null, condition: "Harpoon Shot hits: the target is pulled up to 15 feet toward you on a failure. A Huge or larger target succeeds automatically", override: true });
          foundry.utils.setProperty(activity, "range", { value: "20", units: "ft", special: "", override: true });
          foundry.utils.setProperty(activity, "target.override", true);
          foundry.utils.setProperty(activity, "target.affects", { type: "creature", count: "1", choice: false, special: "" });
          foundry.utils.setProperty(activity, "duration", instantDuration());
        }
      },
    };
  }

}
