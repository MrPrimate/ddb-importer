import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";

const INSTANT = { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"];

// the curse outlives attunement ("until you are targeted by a remove curse spell")
const CURSE_VISIBILITY = { requireMagic: false } as I5eActivity["visibility"];

/** A curse activity stays on the sheet after attunement ends. */
function cursed(activity: IDDBAdditionalActivity): IDDBAdditionalActivity {
  return { ...activity, overrides: { ...activity.overrides, data: { ...activity.overrides?.data, visibility: CURSE_VISIBILITY } } };
}

interface IXeluanEffect {
  statuses?: string[];
  duration?: { expiry?: string | null };
  system?: { changes?: IActiveEffectChangeData[] };
}

/**
 * Shard of Xeluan (Keys from the Golden Vault): DDB's Strength +4 (max 22) and +1 spell attack effect is
 * kept. Its curse: on a 1 on an attack roll, ability check or saving throw, roll a d6 on the Shard
 * Misfortunes table. The parse made one save mixing the table's quake (DC 16 Dexterity or prone)
 * with its force darts; they are split: Ground Shakes (the save, prone, 10 feet around you), Force
 * Darts (3 x (1d4 + 1) force on a random creature within 30 feet), and Shard Misfortune (the d6, with
 * the poisoned, stunned, hostile beasts and bad luck results as effects to apply), all usable after
 * attunement ends, as the curse lasts until removed.
 */
export default class ShardOfXeluan extends DDBEnricherData {

  static MISFORTUNE = "Shard Misfortune";

  override get activity(): IDDBActivityData {
    return {
      name: "Ground Shakes",
      activationType: "special",
      activationCondition: "Misfortune 3: you and each creature within 10 feet of you",
      noConsumeTargets: true,
      removeDamageParts: true,
      data: {
        target: {
          override: true,
          affects: { type: "creature", count: "", choice: false },
          template: { contiguous: false, type: "radius", size: "10", units: "ft" },
        },
        range: { override: true, value: null, units: "self", special: "" },
        duration: INSTANT,
        visibility: CURSE_VISIBILITY,
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      cursed(itemFeature(ShardOfXeluan.MISFORTUNE, {
        condition: "Cursed, when you roll a 1 on an attack roll, an ability check or a saving throw, unless a misfortune is already in effect",
        roll: { formula: "1d6", name: "Misfortune" },
        effects: true,
      })),
      cursed(itemProperty("Force Darts", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "Misfortune 4: three darts at one random creature within 30 feet of you (you, if none), each hitting automatically",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 4, bonus: "3", type: "force" })],
        range: { value: "30", units: "ft" },
        noeffect: true,
        data: { duration: INSTANT },
      })),
    ];
  }

  /**
   * The parse gave the prone status the stunned row's "end of your next turn"; prone lasts until you
   * stand. DDB's Strength maximum is an add of 2, which reads 2 on an actor with no stored maximum
   * (as the Nether Scroll of Azumar): an upgrade to 22.
   */
  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        for (const effect of (enricher.data.effects ?? []) as IXeluanEffect[]) {
          if (effect.statuses?.includes("prone") && effect.duration) effect.duration.expiry = null;
          for (const change of effect.system?.changes ?? []) {
            if (change.key !== "system.abilities.str.max") continue;
            change.type = "upgrade";
            change.value = "22";
          }
        }
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const misfortune = (name: string, description: string, extra: Partial<IDDBEffectHint> = {}, expiry: Partial<IDDBEffectHint["options"]> = { durationSeconds: null, expiry: null }): IDDBEffectHint => ({
      name: `Shard Misfortune: ${name}`,
      activityMatch: ShardOfXeluan.MISFORTUNE,
      options: { transfer: false, description, ...expiry },
      ...extra,
    });
    return [
      misfortune("Cut", "Misfortune 1: poisoned until the next dawn (remove it then).", { statuses: ["Poisoned"] }),
      misfortune("Vision", "Misfortune 2: stunned until the end of your next turn.", { statuses: ["Stunned"] }, { expiry: "sourceEnd" }),
      misfortune("Hostile Beasts", "Misfortune 5: until the next dawn, Beasts with an Intelligence of 3 or lower are hostile to you (remove it then)."),
      misfortune("Bad Luck", "Misfortune 6: until the next dawn, Disadvantage on ability checks (remove it then).", { changes: [DDBEnricherData.ChangeHelper.ruleDisadvantageChange("check")] }),
    ];
  }

}
