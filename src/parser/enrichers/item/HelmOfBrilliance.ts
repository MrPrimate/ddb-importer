import DDBEnricherData from "../data/DDBEnricherData";
import { regionPlacer, regionTrigger } from "../data/RegionBuilders";
import { itemCastSpellName, setItemCastDetails } from "./_ItemActivities";
import { activitySave, selfRange, targetPatch } from "../data/ActivityShapes";

/**
 * A multi-property helm. The parser's single save is the closest match for the beams released
 * when the helm is destroyed, so it is reshaped into that; the diamond light becomes a 30-foot
 * emanation on the wearer whose region rolls the radiant damage for any Undead that starts its
 * turn inside. The helm's spells arrive as cast activities from DDB's own spell list or the
 * description; each destroys one gem of its type, so each cast has its own uses that never recover.
 * The helm's gem counts are rolled (1d10 diamonds to 4d10 opals) and a uses maximum cannot hold
 * dice, so the maximum is the most the roll allows and the condition says to spend the shortfall:
 * spent uses survive a re-import (retainActivityUseSpent), a hand-edited maximum would not.
 * the fire opal's flames are an enchantment on a weapon; this one adds the extra 1d6 Fire damage to the weapon's attack.
 */
export default class HelmOfBrilliance extends DDBEnricherData {

  static FLAMES_NAME = "Fire Opal Flames";

  /** Each spell's gem and how many the helm is set with. */
  static GEMS: Record<string, { gem: string; dice: number }> = {
    "Daylight": { gem: "opal", dice: 4 },
    "Fireball": { gem: "fire opal", dice: 3 },
    "Prismatic Spray": { gem: "diamond", dice: 1 },
    "Wall of Fire": { gem: "ruby", dice: 2 },
  };

  // the gem uses never recover, so a re-import keeps those spent
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    for (const activity of Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
      if (activity.type !== "cast") continue;
      const gem = HelmOfBrilliance.GEMS[itemCastSpellName(activity)];
      if (!gem) continue;
      activity.uses = { spent: 0, max: `${gem.dice * 10}`, recovery: [] };
      foundry.utils.setProperty(activity, "consumption.targets", [
        { type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
      ]);
    }
    // all four take an action, so the override only adds the condition
    setItemCastDetails(this.data, Object.fromEntries(Object.entries(HelmOfBrilliance.GEMS).map(([spell, gem]) => [spell, {
      activation: {
        type: "action" as const,
        value: 1,
        condition: `Destroys one of the helm's ${gem.dice}d10 ${gem.gem}s: spend the uses the roll falls short of ${gem.dice * 10}`,
      },
      dc: 18,
    }])));
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Destruction: Beams of Light",
      targetType: "creature",
      activationType: "special",
      activationCondition: "Rolled a 1 on the d20 after failing a save against a spell and taking Fire damage",
      removeDamageParts: true,
      noConsumeTargets: true,
      data: {
        save: activitySave({ ability: ["dex"], dc: "17" }),
        damage: { onSave: "none" },
        target: targetPatch({
          type: "creature",
          template: { contiguous: false, type: "radius", size: "60", units: "ft" },
          override: true,
        }),
        range: selfRange(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      regionPlacer("Diamond Light", {
        template: { type: "radius", size: "30" },
        activationType: "special",
        activationCondition: "While the helm has at least one diamond",
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenTurnStart"],
            activityName: "Diamond Light Damage",
            types: ["undead"],
            excludeSelf: true,
          }),
        ],
      }),
      regionTrigger("Diamond Light Damage", {
        condition: "An Undead starts its turn in the helm's light",
        damageParts: [
          DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["radiant"] }),
        ],
      }),
      {
        init: { name: HelmOfBrilliance.FLAMES_NAME, type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT },
        build: { generateActivation: true, generateConsumption: false },
        overrides: {
          activationType: "action",
          activationCondition: "While the helm has at least one fire opal, on a weapon you are holding",
          noConsumeTargets: true,
          noTemplate: true,
          targetType: "object",
          targetCount: "1",
          data: {
            restrictions: { type: "weapon", allowMagical: true },
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Burst Into Flames",
        type: "enchant",
        activityMatch: HelmOfBrilliance.FLAMES_NAME,
        options: {
          transfer: false,
          description: "The weapon deals an extra 1d6 Fire damage on a hit until you use a Bonus Action to end the flames or stop holding it.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("{} (Flaming)", 20, "name"),
          DDBEnricherData.ChangeHelper.unsignedAddChange(
            JSON.stringify({ number: 1, denomination: 6, types: ["fire"] }),
            20,
            "activities[attack].damage.parts",
          ),
        ],
      },
    ];
  }

}
