import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";

interface IMedal {
  activationType: TActivationCost;
  condition: string;
  /** a self effect for the hour, or the reaction's round */
  effect?: { changes: IActiveEffectChangeData[]; seconds?: number; expiry?: T5eEffectExpiry; description: string };
  temphp?: boolean;
}

/**
 * The medals of Call of the Netherdeep (Critical Role), one enricher through the "Medal of " hint:
 * each has one use and then becomes nonmagical (kept spent, not deleted). Muscle, Wit and the Maze give
 * Advantage for an hour (DDB's modifiers made that permanent: cleared), the Conch a swimming speed for
 * an hour, the Wetlands an hour ignoring difficult terrain, the Horizonback +5 AC as a reaction until
 * the start of your next turn, and the Meat Pie 2d4 + 2 temporary hit points.
 */
export default class NetherdeepMedal extends DDBEnricherData {

  get medal(): IMedal | null {
    const helper = DDBEnricherData.ChangeHelper;
    const hour = 3600;
    const checkAndSave = (ability: string) => [helper.advantageAbilityCheckChange(ability), helper.advantageAbilitySaveChange(ability)];
    // by the exact name: the hint reaches any "Medal of " record (a homebrew "Medal of the Witch")
    const medals: Record<string, IMedal> = {
      "Medal of Muscle": { activationType: "action", condition: "Squeeze it in your palm", effect: { changes: checkAndSave("str"), seconds: hour, description: "Advantage on Strength checks and Strength saving throws." } },
      "Medal of Wit": { activationType: "action", condition: "Press it to your temple", effect: { changes: checkAndSave("int"), seconds: hour, description: "Advantage on Intelligence checks and Intelligence saving throws." } },
      "Medal of the Maze": { activationType: "action", condition: "Trace the maze: you also know the quickest route to the end of any nonmagical path or maze", effect: { changes: [helper.advantageAbilityCheckChange("wis")], seconds: hour, description: "Advantage on Wisdom checks, and you know the quickest route to the end of any nonmagical path or maze." } },
      "Medal of the Conch": { activationType: "action", condition: "Rub the medal", effect: { changes: [helper.upgradeChange("@attributes.movement.speeds.walk", 20, "system.attributes.movement.speeds.swim")], seconds: hour, description: "A swimming speed equal to your walking speed." } },
      "Medal of the Wetlands": { activationType: "action", condition: "Trace the edge of the medal", effect: { changes: [helper.unsignedAddChange("all", 20, "system.attributes.movement.ignoredDifficultTerrain")], seconds: hour, description: "Difficult terrain doesn't cost you extra movement." } },
      "Medal of the Horizonback": { activationType: "reaction", condition: "When you would be hit by an attack from a creature you can see, while wearing the medal: +5 AC, including against that attack", effect: { changes: [helper.unsignedAddChange("5", 20, "system.attributes.ac.bonus")], expiry: "sourceStart", description: "+5 AC until the start of your next turn." } },
      "Medal of the Meat Pie": { activationType: "action", condition: "Press the medal to your mouth", temphp: true },
    };
    return medals[this.ddbParser?.originalName ?? this.name] ?? null;
  }

  // the "Medal of " hint can reach a homebrew medal: leave anything unknown as parsed
  override get clearAutoEffects(): boolean {
    return Boolean(this.medal);
  }

  override get type(): IDDBActivityType | null {
    const medal = this.medal;
    if (!medal) return null;
    return medal.temphp ? DDBEnricherData.ACTIVITY_TYPES.HEAL : DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData | null {
    const medal = this.medal;
    if (!medal) return null;
    return {
      type: medal.temphp ? DDBEnricherData.ACTIVITY_TYPES.HEAL : DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      name: "Use Medal",
      activationType: medal.activationType,
      activationCondition: `${medal.condition}; the medal then becomes nonmagical`,
      addItemConsume: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: medal.effect?.seconds
          ? { value: "1", units: "hour", special: "", override: true }
          : medal.effect ? { value: "1", units: "round", special: "Until the start of your next turn", override: true } : { value: "", units: "inst", special: "", override: true },
        ...(medal.temphp ? { healing: DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, bonus: "2", types: ["temphp"] }) } : {}),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const effect = this.medal?.effect;
    if (!effect) return [];
    return [{
      name: this.data.name,
      activityMatch: "Use Medal",
      changes: effect.changes,
      options: {
        transfer: false,
        ...(effect.seconds ? { durationSeconds: effect.seconds } : { expiry: effect.expiry }),
        description: effect.description,
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return this.medal ? itemUses(this, "1") : {};
  }

}
