import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { activityActivation, rangePatch, specialActivation } from "../../data/ActivityShapes";

/**
 * The save deals nothing itself: a creature that fails it is struck by the implement the juggernaut
 * picks, Flying Stone (Bludgeoning damage, Incapacitated until the start of the juggernaut's next
 * turn) or Scything Shrapnel (Slashing damage, then a wound dealing Necrotic damage at the start of
 * each of the target's turns until it regains hit points or is stanched). Each option is an
 * activity used on the failed save.
 */
export default class DeadlyShaping extends _MonsterFeatureSupport {

  static LABELS = ["Flying Stone", "Scything Shrapnel"];

  option(label: string): string {
    return this.optionText(label, DeadlyShaping.LABELS) ?? "";
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return { removeDamageParts: true };
  }

  #onFailed(name: string, id: string, text: string, build: IDDBActivityBuild = {}): IDDBAdditionalActivity {
    const extra = this.extra(name, id, "damage", {
      generateDamage: true,
      damageParts: this.damageTokens(text).slice(0, 1).map((token) => token.part),
      activationOverride: specialActivation("The target fails the saving throw"),
      rangeOverride: rangePatch({ units: "ft", value: "60" }),
      ...build,
    });
    extra.overrides = { noConsumeTargets: true };
    return extra;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const stone = this.option("Flying Stone");
    const shrapnel = this.option("Scything Shrapnel");
    const wound = this.damageTokens(shrapnel)[1];
    return [
      ...(stone ? [this.#onFailed("Flying Stone", "ddbFlyingStone01", stone)] : []),
      ...(shrapnel ? [this.#onFailed("Scything Shrapnel", "ddbScythingShrp1", shrapnel)] : []),
      ...(wound
        ? [
          this.extra("Shrapnel Wound", "ddbShrapnelWnd01", "damage", {
            generateDamage: true,
            damageParts: [this.damage(wound.formula, wound.type, { recurring: true })],
            activationOverride: activityActivation({
              type: "turnStart",
              condition: "At the start of each of the wounded creature's turns, until it regains hit points or a creature stanches the wound (DC 15 Wisdom (Medicine) check as an action).",
            }),
          }),
        ]
        : []),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Flying Stone: Incapacitated",
        statuses: ["Incapacitated"],
        activityMatch: "Flying Stone",
        options: { expiry: "sourceStart" },
      },
      {
        name: "Scything Shrapnel: Wound",
        activityMatch: "Scything Shrapnel",
        options: {
          description: "Wounded by shrapnel, taking Necrotic damage at the start of each of its turns. The wound ends if the creature regains any hit points, or if a creature uses an action to stanch it with a successful DC 15 Wisdom (Medicine) check.",
        },
      },
    ];
  }

}
