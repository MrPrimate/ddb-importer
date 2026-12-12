import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { durationPatch, instantDuration, selfEnchant, selfRange, specialActivation, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Stalagmight Geode (The Griffon's Saddlebag: Book Two), a +1 greatclub (DDB's) whose crystals grow:
 * when you hit a creature and roll the damage die's maximum, the die grows one size, up to a d12
 * (Crystal Growth, a self-enchantment with a d10 and a d12 profile). Right after you roll a 12 on the
 * d12, each other creature within 5 feet of it makes a DC 15 Dexterity save, 1d12 piercing or half
 * (Crystal Shrapnel, DDB's save), and the die drops back to a d8 (remove the enchantment).
 */
export default class StalagmightGeode extends DDBEnricherData {

  static GROWTH = "Crystal Growth";

  /** DDB's parsed saves and checks stay beside the activities this adds. */
  override get keepParsedActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(StalagmightGeode.GROWTH, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        data: {
          enchant: selfEnchant(),
          restrictions: weaponRestrictions({ allowMagical: true }),
          duration: durationPatch({ units: "spec", value: "", special: "Until the crystals explode" }),
        },
      }, {
        activationOverride: specialActivation("You hit a creature and roll the maximum on the weapon's damage die: pick the next die size. Use it again to remove the growth when the crystals explode"),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [10, 12].map((size) => ({
      type: "enchant" as const,
      name: `Crystal Growth: d${size}`,
      activityMatch: StalagmightGeode.GROWTH,
      changes: [helper.overrideChange(`${size}`, 20, "system.damage.base.denomination")],
      options: {
        durationSeconds: null,
        expiry: null,
        description: `The crystals have grown: the greatclub's damage die is a d${size}.`,
      },
    }));
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type !== "save") continue;
          activity.name = "Crystal Shrapnel";
          foundry.utils.setProperty(activity, "activation", { type: "special", value: null, condition: "Right after you roll a 12 on the greatclub's d12 damage die: each creature other than you within 5 feet of it. The damage die then becomes a d8 again", override: true });
          foundry.utils.setProperty(activity, "range", selfRange());
          foundry.utils.setProperty(activity, "duration", instantDuration());
        }
      },
    };
  }

}
