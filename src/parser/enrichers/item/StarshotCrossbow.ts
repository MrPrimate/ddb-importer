import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemFeature } from "./_ItemActivities";
import { feetRange } from "../data/ActivityShapes";

/**
 * Starshot Crossbow (The Book of Many Things), the three crossbows (the hint; DDB's ammunition-typed
 * root is left as parsed): it ignores the loading property (dropped) and makes its own ammunition;
 * 3 charges (1d3 at dawn, DDB's); as a bonus action, a charge invokes a constellation: Balance (the
 * next hit before the end of your next turn heals you or a creature within 30 feet 1d8 + your
 * proficiency bonus: Balance Healing), Flames (2d8 fire on hits until the end of your next turn: DDB's
 * restricted attack, renamed Flames Attack, with the bolt's damage too) or Rogue (invisible until the end of your next turn).
 */
export default class StarshotCrossbow extends DDBEnricherData {

  get isWeapon(): boolean {
    return this.data.type === "weapon";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isWeapon) return [];
    const constellation = (name: string, condition: string) => itemFeature(`Constellation: ${name}`, {
      activationType: "bonus",
      condition,
      charges: "1",
      effects: true,
    });
    return [
      constellation("Balance", "The next time you hit with this crossbow before the end of your next turn, use Balance Healing"),
      constellation("Flames", "Until the end of your next turn, attack with the Flames Attack (2d8 fire more)"),
      constellation("Rogue", "You and what you wear and carry are invisible until the end of your next turn"),
      itemActivity("Balance Healing", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        activationCondition: "On the first hit after invoking Balance: you or another creature of your choice within 30 feet",
        targetType: "creature",
        targetCount: "1",
        data: {
          range: feetRange("30"),
          healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, bonus: "@prof", type: "healing" }),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isWeapon) return [];
    const timed = (name: string, description: string, extra: Partial<IDDBEffectHint> = {}): IDDBEffectHint => ({
      name: `Starshot: ${name}`,
      activityMatch: `Constellation: ${name}`,
      options: { transfer: false, expiry: "sourceEnd", description },
      ...extra,
    });
    return [
      timed("Balance", "The next hit with the Starshot crossbow before the end of your next turn heals you or a creature within 30 feet (Balance Healing)."),
      timed("Flames", "Until the end of your next turn, attacks with the Starshot crossbow deal 2d8 extra fire damage on a hit (use the Flames Attack)."),
      timed("Rogue", "Invisible until the end of your next turn.", { statuses: ["Invisible"] }),
    ];
  }

  /**
   * The crossbow ignores the loading property. DDB's restricted Flames attack rolls only the 2d8: it
   * also takes the bolt's own damage, and is named for when to use it.
   */
  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const system = enricher.data.system as { properties?: string[]; activities?: Record<string, I5eActivity> };
        if (Array.isArray(system.properties)) system.properties = system.properties.filter((property) => property !== "lod");
        for (const activity of Object.values(system.activities ?? {})) {
          if (!activity.name?.startsWith("Restriction: Constellation: Flames")) continue;
          activity.name = "Flames Attack";
          foundry.utils.setProperty(activity, "damage.includeBase", true);
          activity.activation = { type: "action", value: 1, condition: "While Constellation: Flames lasts (until the end of your next turn)", override: true } as I5eActivity["activation"];
        }
      },
    };
  }

}
