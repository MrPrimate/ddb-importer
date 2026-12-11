import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemCast, itemFeature, itemProperty, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";
import { actionActivation, activityDuration, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Silken Spite, an Arm of the Betrayers (Explorer's Guide to Wildemount; Dormant, Awakened, Exalted,
 * the unsuffixed record carrying the exalted text). Dormant: +1 (DDB's), languages, darkvision and a
 * climbing speed (DDB's), spider climbing and web immunity (by hand), and an action coats the blade
 * for 1 minute or until a hit: a DC 13 Constitution save or poisoned for 1 hour, unconscious too on
 * a failure by 5 or more. Awakened: +2, DC 15, and cloudkill, darkness, levitate and web each once per
 * dawn. Exalted: +3, DC 17, darkvision through magical darkness, and once per dawn a bonus-action
 * teleport of up to 60 feet between areas of dim light or darkness. The parser's generic save and
 * its two poisoned effects are replaced.
 */
export default class SilkenSpite extends WeaponProperties {

  static SPELLS = ["Cloudkill", "Darkness", "Levitate", "Web"];

  static COAT = "Coat Blade";

  static VENOM = "Spite Venom";

  get dc(): number {
    return [13, 15, 17][this.stage];
  }

  override get activity(): IDDBActivityData {
    return {
      noeffect: true,
      primaryOnly: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      itemFeature(SilkenSpite.COAT, {
        activationType: "action",
        condition: "The poison lasts for 1 minute or until an attack with the rapier hits a creature",
        duration: activityDuration({ units: "minute", value: "1" }),
      }),
      itemProperty(SilkenSpite.VENOM, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], dc: `${this.dc}` },
        condition: "An attack with the coated rapier hits a creature. On a failure by 5 or more it is also unconscious while poisoned this way, waking if it takes damage or is shaken awake",
        data: { duration: activityDuration({ units: "hour", value: "1" }) },
      }),
      ...(this.stage >= 1
        ? SilkenSpite.SPELLS
          .filter((spell) => !shipped.includes(spell))
          .map((spell) => itemCast(spell, { dc: this.stage >= 2 ? 17 : 15, perPeriod: "dawn" }))
        : []),
      ...(this.stage >= 2
        ? [itemFeature("Shadow Step", {
          type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
          activationType: "bonus",
          condition: "While holding the rapier in dim light or darkness: to an unoccupied space you can see that is also in dim light or darkness",
          period: "dawn",
          range: feetRange("60"),
        })]
        : []),
    ];
  }

  override async cleanup(): Promise<void> {
    if (this.stage < 1) return;
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastUses(data, { limited: SilkenSpite.SPELLS, period: "dawn" });
    setItemCastDetails(data, Object.fromEntries(SilkenSpite.SPELLS.map((spell) => [
      spell,
      { dc: this.stage >= 2 ? 17 : 15, activation: actionActivation("While holding the rapier") },
    ])));
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Silken Spite: Poisoned",
        activityMatch: SilkenSpite.VENOM,
        statuses: ["Poisoned"],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Poisoned for 1 hour. If you failed the save by 5 or more, you are also unconscious while poisoned this way; you wake if you take damage or another creature uses its action to shake you awake.",
        },
      },
    ];
  }

  // the exalted teleport and the spells have their own once-per-dawn uses
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, ...this.noItemUses };
  }

}
