import DDBEnricherData from "../../data/DDBEnricherData";
import { regionPlacer, regionTrigger } from "../../data/RegionBuilders";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { durationPatch } from "../../data/ActivityShapes";

const GAS = "Lingering Gas";
const GAS_DAMAGE = "Gas Damage";

/**
 * The parser takes the lingering gas's damage for the cone's. The cone keeps its own damage. The
 * cylinder of gas is placed where the cone meets the ground and lasts one round, and its region
 * rolls the gas's damage on each creature that starts its turn inside.
 */
export default class HarmfulBreath extends _MonsterFeatureSupport {

  get coneSentence(): string {
    return this.sentences(this.text).find((sentence) => (/\bsaving throw, taking \d+ \(\d+d\d+\) \w+ damage on a failed save\b/i).test(sentence)) ?? "";
  }

  get gasSentence(): string {
    return this.sentences(this.text).find((sentence) => (/\bthat starts its turn in the cylinder takes\b/i).test(sentence)) ?? "";
  }

  get cylinder(): { radius: string; height: string } | null {
    const match = (/\b(\d+)-foot-high, (\d+)-foot-radius cylinder\b/i).exec(this.text);
    return match ? { height: match[1], radius: match[2] } : null;
  }

  override get activity(): IDDBActivityData | null {
    const parts = this.damageTokens(this.coneSentence).map((token) => token.part);
    if (parts.length === 0) return null;
    return { primaryOnly: true, removeDamageParts: true, damageParts: parts };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const damageParts = this.damageTokens(this.gasSentence).map((token) => token.part);
    const cylinder = this.cylinder;
    if (damageParts.length === 0 || !cylinder) return [];
    const placer = regionPlacer(GAS, {
      template: { type: "cylinder", size: cylinder.radius, height: cylinder.height, count: "1" },
      rangeSpecial: "A point where the cone meets the ground",
      activationType: "special",
      activationCondition: "After the breath, until the start of the dragon's next turn",
      duration: durationPatch({ units: "round", value: "1" }),
      behaviors: [DDBEnricherData.BehaviorHelper.activity({ events: ["tokenTurnStart"], activityName: GAS_DAMAGE })],
    });
    const trigger = regionTrigger(GAS_DAMAGE, {
      condition: "A creature starts its turn in the gas",
      damageParts,
    });
    trigger.overrides = { ...trigger.overrides, noeffect: true };
    return [
      { ...placer, id: "ddbHarmfulGas001" },
      { ...trigger, id: "ddbHarmfulGasDmg" },
    ];
  }

}
