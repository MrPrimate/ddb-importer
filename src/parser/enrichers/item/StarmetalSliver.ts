import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivityId, itemFeature } from "./_ItemActivities";
import { activityRoll, attackPatch, bonusActivation, damagePatch, instantDuration, rangePatch } from "../data/ActivityShapes";

/**
 * Starmetal Sliver (The Griffon's Saddlebag: Book Two), a dagger: an action tosses it into orbit
 * around you (Toss into Orbit); another creature can grab it with an action by hitting AC 24 or a DC
 * 24 Dexterity (Acrobatics) check, and an action seizes it back. While it orbits, taking the Attack
 * action lets your bonus action have it attack a target within 10 feet with your attack roll and
 * damage modifier (Orbiting Strike), and a ranged weapon attack that hits you deals 1d10 + 4 less,
 * stopping the missile at 0 (Gravitational Ward). The orbit's properties are hidden until attuned.
 */
export default class StarmetalSliver extends DDBEnricherData {

  static STRIKE = "Orbiting Strike";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const orbit = "While the dagger orbits you";
    const ward = itemFeature("Gravitational Ward", {
      activationType: "special",
      condition: `${orbit}, you are hit by a ranged weapon attack: the damage is reduced, and at 0 the missile stops and falls at your feet`,
      roll: activityRoll({ formula: "1d10 + 4", name: "Damage Reduction" }),
    });
    foundry.utils.setProperty(ward, "overrides.requireMagic", true);
    return [
      itemFeature("Toss into Orbit", {
        activationType: "action",
        condition: "The dagger orbits you 1d3 feet away. A creature can grab it with an action, hitting AC 24 or succeeding on a DC 24 Dexterity (Acrobatics) check; an action seizes it to wield or stow",
      }),
      {
        init: { name: StarmetalSliver.STRIKE, type: DDBEnricherData.ACTIVITY_TYPES.ATTACK, id: itemActivityId(StarmetalSliver.STRIKE) },
        build: {
          generateAttack: true,
          generateDamage: true,
          generateActivation: true,
          generateConsumption: false,
          includeBaseDamage: true,
          activationOverride: bonusActivation(`${orbit} and you take the Attack action: the dagger attacks a target within 10 feet of you, then returns to orbit`),
          noeffect: true,
        },
        overrides: {
          noConsumeTargets: true,
          noeffect: true,
          allowCritical: true,
          requireMagic: true,
          data: {
            attack: attackPatch({ type: "melee", classification: "weapon" }),
            damage: damagePatch({ includeBase: true, parts: [] }),
            range: rangePatch({ override: true, value: "10", units: "ft", special: "" }),
            duration: instantDuration(),
          },
        },
      },
      ward,
    ];
  }

}
