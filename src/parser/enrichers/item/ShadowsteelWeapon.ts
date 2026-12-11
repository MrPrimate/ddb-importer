import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Shadowsteel weapons (Grim Hollow Campaign Guide), each "Shadowsteel <blade>" record and the
 * "Shadowsteel Blades" root (typed as ammunition, so it gets nothing). Attacks with the blade have
 * Advantage against a target wearing Medium or Heavy armor: an AC5e rule on this weapon's attacks
 * (`opponentActor.hasArmorMedium`/`hasArmorHeavy`), and without AC5e a disabled effect to enable
 * against such a target. A creature hit makes a DC 14 Constitution save or is Stunned until the end
 * of its next turn (Shadowsteel Agony, after the hit); a natural 1 on your first attack roll of a
 * turn with the blade forces the same save on you (Shadowsteel Backlash). Both are hidden until you
 * attune.
 */
export default class ShadowsteelWeapon extends WeaponProperties {

  static AGONY = "Shadowsteel Agony";

  static BACKLASH = "Shadowsteel Backlash";

  get isWeapon(): boolean {
    return this.data.type === "weapon";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isWeapon) return [];
    // the effects end on their own, so the "for hours" DDB reads from the text is not the activity's
    const data: Partial<I5eActivity> = { duration: instantDuration() };
    return [
      itemProperty(ShadowsteelWeapon.AGONY, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], formula: "14" },
        condition: "A creature hit by the blade: Stunned until the end of its next turn on a failed save",
        range: { value: null, units: "spec", special: "The creature hit" },
        requireMagic: true,
        data,
      }),
      itemProperty(ShadowsteelWeapon.BACKLASH, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], formula: "14" },
        condition: "You roll a natural 1 on your first attack roll of a turn with the blade: you are Stunned until the end of your next turn on a failed save",
        selfTarget: true,
        requireMagic: true,
        data,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isWeapon) return [];
    const helper = DDBEnricherData.ChangeHelper;
    const description = "Attacks with the Shadowsteel blade have Advantage against a target wearing Medium or Heavy armor.";
    return [
      ...[ShadowsteelWeapon.AGONY, ShadowsteelWeapon.BACKLASH].map((activity) => ({
        name: `${activity}: Stunned`,
        activityMatch: activity,
        statuses: ["Stunned"],
        options: { transfer: false, durationSeconds: 12, expiry: "targetEnd" as const },
      })),
      {
        name: "Shadowsteel: Armor Breaker",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(`${helper.ac5eSelfItemCondition()} && (opponentActor.hasArmorMedium || opponentActor.hasArmorHeavy)`, 20, "flags.automated-conditions-5e.attack.advantage"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name: "Shadowsteel: Armor Breaker",
        ac5eNever: true,
        changes: [helper.advantageAttackChange("mwak")],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: `${description} Enable this effect while attacking such a target with the blade (it covers every melee weapon attack).`,
        },
      },
    ];
  }

}
