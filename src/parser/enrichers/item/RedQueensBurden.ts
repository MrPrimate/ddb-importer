import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemFeature, itemHeal, itemProperty, weaponDamageBonus, weaponDamageEnchantment } from "./_ItemActivities";
import { activityDuration, activityTemplate, attackPatch, damagePatch, instantDuration, permanentDuration, selfRange, specialRange } from "../data/ActivityShapes";

/**
 * Red Queen's Burden (The Griffon's Saddlebag: Book Two): a +1 glaive (Strength 17 to wield) whose hits
 * deal an extra 1d6 fire (a passive enchantment's damage rule on the glaive's attacks, while
 * attuned). 7 charges, 1d6 + 1 back at dawn (DDB's):
 * - Cower: after a hit, 2 charges; hostile creatures within 15 feet make a DC 17 Wisdom save or are
 *   frightened of you until the end of your next turn (the target of the attack at Disadvantage).
 * - Execute: after an attack as part of the Attack action, 1 charge; a willing creature that can see
 *   and hear you makes one weapon attack with its reaction, dealing an extra 2d6 fire on a hit.
 * - Survive: a bonus action and 1 or more charges give another creature 5 temporary hit points per
 *   charge plus your Strength modifier.
 * - Unyielding Pillar: at the start of your turn, 2 charges; speed 0, +2 AC and up to three reactions
 *   (one a turn) until the start of your next turn, each able to make a melee attack against a creature
 *   within 10 feet attacking you or another (Pillar Strike); a hit makes it save (DC 15 Wisdom) or its
 *   speed becomes 0 until the start of its next turn.
 * - Flaw: after 24 consecutive hours attuned, psychic vulnerability and Disadvantage on Intelligence
 *   (Investigation) checks (Hotheaded, applied to you so unattuning does not suppress it).
 * DDB's restricted attack and parsed saves are replaced.
 */
export default class RedQueensBurden extends WeaponProperties {

  static COWER = "Cower";

  static PILLAR = "Unyielding Pillar";

  static PILLAR_HOLD = "Pillar Hold";

  static HOTHEADED = "Hotheaded";

  override get activity(): IDDBActivityData {
    return {
      noeffect: true,
      data: {
        damage: damagePatch({ includeBase: true, parts: [] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const instant = { duration: instantDuration() } as Partial<I5eActivity>;
    return [
      itemProperty(RedQueensBurden.COWER, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], dc: "17" },
        activationType: "special",
        condition: "When you hit a target with the glaive: \"Cower.\" Hostile creatures within 15 feet; the target of the attack has Disadvantage on the save",
        range: selfRange(),
        template: activityTemplate({ type: "radius", size: "15" }),
        charges: "2",
        data: instant,
      }),
      itemProperty("Execute", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["fire"] })],
        activationType: "special",
        condition: "Immediately after you attack with the glaive as part of the Attack action: \"Execute.\" A willing creature other than you that can see and hear you makes one weapon attack with its reaction; the damage is its extra fire on a hit",
        range: specialRange("The creature the commanded ally hits"),
        charges: "1",
        noeffect: true,
        data: instant,
      }),
      itemHeal("Survive", DDBEnricherData.basicDamagePart({ customFormula: "5 * @scaling + @abilities.str.mod", types: ["temphp"] }), {
        activationType: "bonus",
        condition: "\"Survive.\" A creature other than you that can see and hear you; scale it to the charges spent",
        range: specialRange("A creature that can see and hear you"),
        charges: "1",
        scalingMax: "7",
        data: instant,
      }),
      itemFeature(RedQueensBurden.PILLAR, {
        activationType: "special",
        condition: "At the start of your turn (no action required): become an unyielding pillar of defense until the start of your next turn",
        charges: "2",
        duration: activityDuration({ units: "round", value: "1" }),
        effects: true,
      }),
      itemActivity("Pillar Strike", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "reaction",
        activationCondition: "While an unyielding pillar: a creature within 10 feet of you makes an attack against you or another target. A hit forces the Pillar Hold save",
        requireMagic: true,
        data: {
          attack: attackPatch({ type: "melee", classification: "weapon" }),
          // the fire comes from the damage enchantment, as on every glaive attack
          damage: damagePatch({ includeBase: true, parts: [] }),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
        targetType: "creature",
        targetCount: "1",
      }, {
        generateAttack: true,
        generateDamage: true,
        includeBaseDamage: true,
        generateRange: false,
      }),
      itemProperty(RedQueensBurden.PILLAR_HOLD, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], dc: "15" },
        activationType: "special",
        condition: "While an unyielding pillar, when you hit a creature with the glaive",
        range: specialRange("The creature hit"),
        data: instant,
      }),
      itemFeature(RedQueensBurden.HOTHEADED, {
        condition: "After 24 consecutive hours attuned to the glaive: the curse takes hold. It lasts until greater restoration is cast on you while you aren't attuned to the glaive (delete the effect then)",
        duration: permanentDuration(),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      weaponDamageEnchantment("Red Queen's Burden: Fire Damage", [weaponDamageBonus(this, "1d6[fire]")], {
        description: "While you are attuned, the glaive deals an extra 1d6 fire damage to any target it hits.",
      }),
      {
        name: "Red Queen's Burden: Frightened",
        activityMatch: RedQueensBurden.COWER,
        statuses: ["Frightened"],
        options: { transfer: false, expiry: "sourceEnd", description: "Frightened of the glaive's wielder until the end of the wielder's next turn." },
      },
      {
        name: "Red Queen's Burden: Unyielding Pillar",
        activityMatch: RedQueensBurden.PILLAR,
        changes: [
          helper.unsignedAddChange("2", 20, "system.attributes.ac.bonus"),
          helper.movementMultiplierChange("0"),
        ],
        options: {
          transfer: false,
          expiry: "sourceStart",
          description: "Speed 0 and +2 AC. You can use up to three reactions before the start of your next turn, no more than one a turn, to make a melee attack with the glaive against a creature within 10 feet that attacks you or another target.",
        },
      },
      {
        name: "Red Queen's Burden: Held Fast",
        activityMatch: RedQueensBurden.PILLAR_HOLD,
        changes: [helper.movementMultiplierChange("0")],
        options: { transfer: false, expiry: "targetStart", description: "Speed 0 until the start of its next turn." },
      },
      {
        name: "Red Queen's Burden: Hotheaded",
        activityMatch: RedQueensBurden.HOTHEADED,
        changes: [
          helper.addChange("psychic", 20, "system.traits.dv.value"),
          helper.skillRollModeChange("inv", helper.DISADVANTAGE),
        ],
        // applied to the actor, so unattuning (which suppresses item effects) does not lift it
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Vulnerability to psychic damage and Disadvantage on Intelligence (Investigation) checks, until greater restoration is cast on you while you aren't attuned to the glaive.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        if (enricher.data.type !== "weapon") return;
        // DDB's record misses the glaive's +1
        foundry.utils.setProperty(enricher.data, "system.magicalBonus", 1);
      },
    };
  }

}
