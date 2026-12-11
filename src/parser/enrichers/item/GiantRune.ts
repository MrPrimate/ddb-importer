import DDBEnricherData from "../data/DDBEnricherData";
import { itemCastSpellName, itemFeature, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { activityDuration, activityRange, bonusActivation, instantDuration, limitedUses } from "../data/ActivityShapes";

/**
 * The giant rune items whose properties include a spell (Orb of the Stein Rune, Pennant of the Vind
 * Rune, Shard of the Ise Rune): each limited property returns on its own short or long rest, so a
 * cast or a limited feature has its own use rather than the item's single one. Meld into stone and
 * levitate are bonus actions. The pennant's feather fall belongs to the boots or cloak the rune is
 * transferred to, so it is no cast of the pennant.
 * The orb's Indomitable Stand (the parser's save) has no limit; it holds enemies that come within 10
 * feet (DC 12 Strength), and Hold Ground applies your own Advantage against forced movement.
 * The pennant's Wind Step (the parser's utility) is an unlimited 20 foot flight, and Wind's Grasp is
 * a once per rest Reaction that negates falling damage. The shard's Frigid Touch (the parser's
 * utility) and Icy Mantle, a touch that zeroes the next bludgeoning, piercing or slashing damage
 * within a minute, each have their own use.
 */
export default class GiantRune extends DDBEnricherData {

  static HOLD_GROUND = "Indomitable Stand: Hold Ground";

  get recordName(): string {
    return this.ddbName;
  }

  // the cast's and the properties' own uses keep their spent count across a re-import; each
  // limited property has its own short rest use, so the item keeps no pool for nothing to spend
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, uses: limitedUses({ max: "" }) };
  }

  override get ignoredDescriptionSpells(): string[] {
    return ["Feather Fall"];
  }

  override get activity(): IDDBActivityData | null {
    const instant: I5eActivityDuration = instantDuration();
    if (this.recordName.startsWith("Orb of the Stein Rune")) {
      return {
        name: "Indomitable Stand",
        activationType: "action",
        activationCondition: "For 1 minute or until you move: an enemy that moves within 10 feet of you must save or be unable to move any farther this turn",
        noConsumeTargets: true,
        data: {
          duration: activityDuration({ units: "minute", value: "1", special: "Or until you move any distance" }),
        },
      };
    }
    if (this.recordName.startsWith("Pennant of the Vind Rune")) {
      return {
        name: "Wind Step",
        activationType: "action",
        activationCondition: "Fly up to 20 feet; if you don't land at the end, you fall unless something else keeps you aloft",
        noConsumeTargets: true,
        data: { duration: instant },
      };
    }
    if (this.recordName.startsWith("Shard of the Ise Rune")) {
      return {
        name: "Frigid Touch",
        activationType: "action",
        activationCondition: "Touch a body of water to freeze the water in a 10-foot-radius sphere around the spot touched",
        noConsumeTargets: true,
        addActivityConsume: true,
        data: {
          uses: limitedUses({ max: "1", period: "sr" }),
          duration: instant,
        },
      };
    }
    return null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.recordName.startsWith("Orb of the Stein Rune")) {
      // the stand's save is for the enemies; the wielder's own Advantage is applied from here
      return [
        itemFeature(GiantRune.HOLD_GROUND, {
          activationType: "special",
          condition: "When you use Indomitable Stand: Advantage against effects that would move you, until you move",
          duration: activityDuration({ units: "minute", value: "1", special: "Or until you move any distance" }),
          effects: true,
        }),
      ];
    }
    if (this.recordName.startsWith("Pennant of the Vind Rune")) {
      return [
        itemFeature("Wind's Grasp", {
          activationType: "reaction",
          period: "sr",
          condition: "When you fall: take no damage from the fall",
        }),
      ];
    }
    if (this.recordName.startsWith("Shard of the Ise Rune")) {
      return [
        itemFeature("Icy Mantle", {
          activationType: "action",
          period: "sr",
          range: activityRange({ units: "touch", value: "" }),
          targetCreature: true,
          condition: "Touch yourself or another creature with water on your finger",
          duration: activityDuration({ units: "minute", value: "1" }),
          effects: true,
        }),
      ];
    }
    return [];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.recordName.startsWith("Orb of the Stein Rune")) {
      return [
        {
          name: "Indomitable Stand",
          activityMatch: GiantRune.HOLD_GROUND,
          options: {
            transfer: false,
            durationSeconds: 60,
            description: "For 1 minute or until you move any distance, you have Advantage on all checks and saving throws to resist effects that force you to move.",
          },
        },
      ];
    }
    if (this.recordName.startsWith("Shard of the Ise Rune")) {
      return [
        {
          name: "Icy Mantle",
          activityMatch: "Icy Mantle",
          options: {
            transfer: false,
            durationSeconds: 60,
            description: "The next time within 1 minute that you take Bludgeoning, Piercing or Slashing damage, that damage is reduced to 0 and the mantle is destroyed (delete this effect).",
          },
        },
      ];
    }
    return [];
  }

  override async cleanup(): Promise<void> {
    const casts = Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})
      .filter((activity) => activity.type === "cast")
      .map((activity) => itemCastSpellName(activity));
    setItemCastUses(this.data, { limited: casts, period: "sr" });
    const bonus = { activation: bonusActivation() };
    setItemCastDetails(this.data, { "Meld into Stone": bonus, "Levitate": bonus });
  }

}
