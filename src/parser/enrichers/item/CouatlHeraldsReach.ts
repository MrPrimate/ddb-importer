import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivityId, itemCheck, itemProperty, weaponStrike } from "./_ItemActivities";
import { couatlFlight, dropCouatlAutoFlight } from "./_CouatlFlight";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Couatl Herald's Reach (The Griffon's Saddlebag: Book One), the root and each bow (the name hint): a +1
 * bow (DDB's bonus) attuned by a good creature. 4 charges, 1d3 + 1 back at dawn (DDB's): a ranged
 * attack against a Large or smaller creature can spend a charge to target a limb, dealing radiant
 * damage instead of its normal type (Pinning Shot, the bow's die in radiant); a hit calls for a DC 15
 * Dexterity save, the limb pinned for up to 1 minute on a failure (Pin the Limb), with Prone, no
 * movement or Disadvantage on attacks as the GM chooses. An action and a DC 15 Strength (Athletics)
 * check by it or a creature within 5 feet frees it (Escape the Tethers). Flight of the Couatls: a
 * disabled effect to enable with three such items attuned.
 */
export default class CouatlHeraldsReach extends WeaponProperties {

  static SHOT = "Pinning Shot";

  static PIN = "Pin the Limb";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const shot = weaponStrike(CouatlHeraldsReach.SHOT, {
      parts: [],
      condition: "A ranged attack against a Large or smaller creature, choosing a limb: the attack deals Radiant damage instead of its normal type (add a magic arrow's or bolt's damage bonus by hand, and for an off-hand attack drop a positive ability modifier from the damage, as off-hand attacks do). Use Pin the Limb on a hit",
      requireMagic: true,
      charges: 1,
    });
    foundry.utils.setProperty(shot, "build.includeBaseDamage", false);
    foundry.utils.setProperty(shot, "overrides.data.damage.includeBase", false);
    const escape = itemCheck("Escape the Tethers", {
      ability: "str",
      skill: "ath",
      dc: "15",
      condition: "The pinned creature, or a creature within 5 feet of it, frees it on a success",
    });
    foundry.utils.setProperty(escape, "overrides.data.range", { value: null, units: "spec", special: "The pinned creature", override: true });
    foundry.utils.setProperty(escape, "overrides.data.midiProperties", { otherActivityCompatible: false });
    return [
      shot,
      itemProperty(CouatlHeraldsReach.PIN, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], formula: "15" },
        condition: "Pinning Shot hits: on a failure the chosen limb is pinned to the target's body or an adjacent surface",
        range: { value: null, units: "spec", special: "The creature you hit" },
        data: {
          duration: activityDuration({ units: "minute", value: "1" }),
          midiProperties: { otherActivityCompatible: false },
        },
      }),
      escape,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    // the root carries the flight too, like every herald's item
    if (this.stopDefaultActivity) return [couatlFlight()];
    return [
      {
        name: "Couatl Herald's Reach: Pinned",
        activityMatch: CouatlHeraldsReach.PIN,
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "A limb is pinned by radiant tethers for up to 1 minute: depending on the limb, Prone, unable to move, or Disadvantage on attack rolls (GM's choice). An action and a DC 15 Strength (Athletics) check, by it or a creature within 5 feet, frees it.",
        },
      },
      couatlFlight(),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        dropCouatlAutoFlight(enricher.data);
        const system = enricher.data.system as { magicalBonus?: number | null; damage?: { base?: I5eDamagePart }; activities?: Record<string, I5eActivity> };
        const shot = system.activities?.[itemActivityId(CouatlHeraldsReach.SHOT)] as I5eAttackActivity | undefined;
        const base = system.damage?.base;
        if (!shot?.damage || !base?.number || !base.denomination) return;
        // the bow's own die, retyped: a non-base part takes neither the item's magic bonus nor its type,
        // and @item.magicalBonus resolves to 0 in a formula, so the parsed bonus is written in
        const bonus = Number(system.magicalBonus ?? 0);
        shot.damage.parts = [DDBEnricherData.basicDamagePart({
          number: base.number,
          denomination: base.denomination,
          bonus: bonus > 0 ? `@mod + ${bonus}` : "@mod",
          types: ["radiant"],
        })];
      },
    };
  }

}
