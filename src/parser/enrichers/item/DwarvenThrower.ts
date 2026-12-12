import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { actionActivation, activityRange, attackPatch, damagePatch, feetRange } from "../data/ActivityShapes";

/**
 * Dwarven Thrower: a +3 warhammer that is thrown (20/60) and flies back to the hand, and deals an
 * extra 1d8 when it hits with a ranged attack, 2d8 against a Giant. DDB's record has neither the
 * Thrown property nor the range, and files the extra dice as restricted modifiers, which became
 * melee "Restriction:" attacks. This follows the official item: the plain attack, a "Throw" ranged
 * attack with the extra die, and (as the official 2014 item has) a "Throw vs Giant". The 2024 extra
 * is Force; the 2014 printing's is untyped, so it takes the hammer's Bludgeoning.
 */
export default class DwarvenThrower extends DDBEnricherData {

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Attack",
      primaryOnly: true,
      // the melee attack keeps the hammer's reach, as the official item's; Throw takes the 20/60
      data: { range: feetRange("5") },
    };
  }

  get #extraType(): string {
    return this.is2014 ? "bludgeoning" : "force";
  }

  #throw(name: string, number: number, condition: string): IDDBAdditionalActivity {
    const parts = [DDBEnricherData.basicDamagePart({ number, denomination: 8, type: this.#extraType })];
    return {
      init: {
        name,
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        id: utils.namedIDStub(name, { prefix: "ddbItem" }),
      },
      build: {
        generateAttack: true,
        generateDamage: true,
        generateActivation: true,
        generateConsumption: false,
        includeBaseDamage: true,
        damageParts: parts,
        activationOverride: actionActivation(condition),
        noeffect: true,
      },
      overrides: {
        noConsumeTargets: true,
        noeffect: true,
        allowCritical: true,
        data: {
          attack: attackPatch({ type: "ranged", classification: "weapon" }),
          damage: damagePatch({ includeBase: true, parts }),
          // no override: the attack takes the hammer's thrown 20/60 set below
          range: activityRange({ units: "", override: false }),
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      this.#throw("Throw", 1, "A ranged attack: the hammer flies back to your hand after it hits or misses"),
      this.#throw("Throw vs Giant", 2, "A ranged attack against a Giant"),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const system = enricher.data.system as { properties?: string[]; range?: Record<string, unknown> };
        system.properties = utils.addToProperties(utils.addToProperties(system.properties ?? [], "thr"), "ret");
        system.range = { ...(system.range ?? {}), value: 20, long: 60, units: "ft" };
      },
    };
  }

}
