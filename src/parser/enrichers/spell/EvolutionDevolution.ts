import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch } from "../data/ActivityShapes";

const ATTACK_TYPES = ["mwak", "rwak", "msak", "rsak"];

/**
 * Lower a speed or sense by `value`, but not below 0. Item and feature grants set these at priority 20,
 * so the reduction runs after them (40) and the floor after that (45), both before speed caps such as
 * Power Word Pain's (`speedCapChanges`, 49 and 50).
 */
function lower(value: number, key: string): IActiveEffectChangeData[] {
  return [
    DDBEnricherData.ChangeHelper.subtractChange(`${value}`, 40, key),
    DDBEnricherData.ChangeHelper.upgradeChange("0", 45, key),
  ];
}

const MAXIMUM_HP_TARGET: I5eActivityTarget = { override: true, affects: { count: "1", type: "creature", choice: false, special: "The changed creature" }, template: {} };

/**
 * Cast is DDB's Wisdom save, which a willing creature can choose to fail. A failure lets the caster
 * apply one change for the 10 minutes, one effect per change in either direction (midi asks for
 * one; each slot level above 2nd adds a different change, applied by hand). Lowered speeds and
 * senses subtract and are then raised back to 0 at a later priority, since dnd5e's formula speeds
 * have no clamped subtract. The hit point change rolls 1d4 + 4 as maximum hit points: Hardier heals
 * that much of the `maximum` type (raising the maximum and current hit points together), Frailer
 * deals it (lowering the maximum; dnd5e lowers current hit points only to the new maximum, so its
 * condition gives the rest and the minimum of 1). Blurred Vision caps light perception as well as
 * the sight range. The changed damage type is a reminder.
 */
export default class EvolutionDevolution extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A willing creature can choose to fail the save",
          override: true,
        }),
        midiProperties: { chooseEffects: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const part = (type: string) => DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "4", type, scalingMode: "none", scalingNumber: null });
    const condition = "The creature failed the save and you pick its hit points; undo the change by hand when the spell ends";
    return [
      slotFreeActivity({
        name: "Hardier",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({ type: "special", value: 1, condition }),
        target: MAXIMUM_HP_TARGET,
        build: { generateHealing: true, healingPart: part("maximum") },
        overrides: { data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Frailer",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        // dnd5e only brings current hit points down to the new maximum
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: `${condition}; then set its current hit points to what they were minus the roll, and neither its maximum nor current hit points can fall below 1`,
        }),
        target: MAXIMUM_HP_TARGET,
        build: { noeffect: true, generateDamage: true, damageParts: [part("maximum")] },
        overrides: { data: { sort: 3 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const speeds = "system.attributes.movement.speeds";
    const darkvision = "system.attributes.senses.ranges.darkvision";
    const change = (name: string, description: string, changes: IActiveEffectChangeData[] = []): IDDBEffectHint => ({
      name: `Evolution/Devolution: ${name}`,
      activityMatch: "Cast",
      options: { expiry: null, description: `${description} This lasts for the spell's 10 minutes.` },
      changes,
    });
    return [
      change("Stronger Attacks", "The damage of all your attacks increases by 1d4.",
        ATTACK_TYPES.map((type) => DDBEnricherData.ChangeHelper.signedAddChange("+1d4", 20, `system.rolls.damage.${type}.bonus`))),
      change("Weaker Attacks", "The damage of all your attacks decreases by 1d4.",
        ATTACK_TYPES.map((type) => DDBEnricherData.ChangeHelper.signedAddChange("-1d4", 20, `system.rolls.damage.${type}.bonus`))),
      change("Faster", "Your speed increases by 20 feet.", [
        DDBEnricherData.ChangeHelper.addChange("20", 20, `${speeds}.walk`),
      ]),
      change("Slower", "Your speed decreases by 20 feet.", lower(20, `${speeds}.walk`)),
      change("Climber", "You gain a climbing speed equal to half your speed.", [
        DDBEnricherData.ChangeHelper.upgradeChange(`floor(@attributes.movement.speeds.walk / 2)`, 5, `${speeds}.climb`),
      ]),
      change("Poorer Climber", "Your climbing speed is reduced by 30 feet, to a minimum of 0.", lower(30, `${speeds}.climb`)),
      change("Flier", "You gain a flying speed of 10 feet.", [
        DDBEnricherData.ChangeHelper.upgradeChange("10", 20, `${speeds}.fly`),
      ]),
      change("Poorer Flier", "Your flying speed is reduced by 30 feet, to a minimum of 0.", lower(30, `${speeds}.fly`)),
      change("Darkvision", "You gain Darkvision out to 60 feet.", [
        DDBEnricherData.ChangeHelper.upgradeChange("60", 20, darkvision),
      ]),
      change("Reduced Darkvision", "Your Darkvision is reduced by 60 feet, to a minimum of 0.", lower(60, darkvision)),
      change("Blurred Vision", "Your normal vision reaches only 60 feet; anything farther is an amorphous blurry shape.", [
        DDBEnricherData.ChangeHelper.tokenChange("token.sight.range", "downgrade", 60, 50),
        // Foundry sees lit targets through light perception (unlimited by default), not the sight
        // range; a downgrade, so shorter sight stays short and the mode keeps its own enabled state. Both run
        // after the priority 20 sight changes items make.
        DDBEnricherData.ChangeHelper.tokenChange("token.detectionModes.lightPerception.range", "downgrade", 60, 50),
      ]),
      change("Changed Damage Type", "One of your attacks or abilities that deals damage deals another type: Acid or Poison for Bludgeoning, Piercing or Slashing damage, otherwise Bludgeoning, Piercing or Slashing. Change it by hand."),
    ];
  }

}
