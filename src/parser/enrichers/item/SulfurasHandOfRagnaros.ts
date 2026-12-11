import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { foldRestrictedAttack } from "./_RestrictedAttacks";
import { activityDuration, activityRange, instantDuration, specialRange } from "../data/ActivityShapes";

/**
 * Sulfuras, Hand of Ragnaros (World of Warcraft): +3 (DDB's) and an extra 1d10 fire on every hit,
 * which DDB ships as a restricted modifier quoting the whole sentence: it moves onto the attack, and
 * the hit sets the creature Burning (1d10 fire at the start of each of its turns instead of the
 * normal burning damage). Ignite the Elements: each effect once per dawn, a Magic action. Eruption
 * is DDB's save, now 120 feet away in a 10-foot-radius, 60-foot-high Cylinder; Boiling Point is a
 * utility with the boiling water's damage beside it; Embersmoke is DDB's Incendiary Cloud cast.
 */
export default class SulfurasHandOfRagnaros extends DDBEnricherData {

  static BOIL = "Boiling Point";

  // the parsed saves stay beside the added activities
  override get keepParsedActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(SulfurasHandOfRagnaros.BOIL, {
        activationType: "action",
        condition: "While holding the weapon: any container or body of water within 1 mile of you boils",
        period: "dawn",
        range: activityRange({ units: "mi", value: "1" }),
        duration: activityDuration({ units: "minute", value: "1" }),
      }),
      itemProperty("Boiling Water", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "A creature that enters the boiling water or starts its turn there",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: ["fire"] })],
        range: specialRange("The boiling water"),
        noeffect: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const burning = (ac5e: boolean): IDDBEffectHint => ({
      name: "Sulfuras: Burning",
      activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.ATTACK],
      ...(ac5e ? { ac5eOnly: true } : { ac5eNever: true, statuses: ["Burning"] }),
      midiChanges: [
        DDBEnricherData.ChangeHelper.customChange(
          "label=Sulfuras: Burning,turn=start,savingThrow=false,damageRoll=1d10,damageType=fire,killAnim=true",
          20,
          "flags.midi-qol.OverTime",
        ),
      ],
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "Set burning by Sulfuras: takes [[/damage 1d10 fire]] at the start of each of its turns instead of the normal burning damage, until the fire is put out (as for the Burning condition).",
      },
    });
    // AC5e rolls the normal 1d4 for the Burning status, so with AC5e the effect is a marker without it
    return [burning(false), burning(true)];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        foldRestrictedAttack(enricher.data, /extra 1d10 Fire/i);
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type !== "save") continue;
          activity.name = "Eruption";
          activity.activation = {
            type: "action",
            value: 1,
            condition: "While holding the weapon: lava erupts centered on a point on the ground you can see",
            override: true,
          } as I5eActivity["activation"];
          activity.range = { value: "120", units: "ft", special: "", override: true } as I5eActivity["range"];
          foundry.utils.setProperty(activity, "target", {
            override: true,
            prompt: true,
            affects: { count: "", type: "creature", choice: false, special: "" },
            template: { count: "", contiguous: false, type: "cylinder", size: "10", width: "", height: "60", units: "ft" },
          });
          activity.duration = instantDuration();
          activity.uses = { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] } as I5eActivity["uses"];
          foundry.utils.setProperty(activity, "consumption.targets", [
            { type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
          ]);
        }
      },
    };
  }

}
