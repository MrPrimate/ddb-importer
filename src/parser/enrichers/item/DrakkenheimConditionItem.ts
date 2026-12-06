import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";

interface IDrakkenheimTrigger {
  /** the activity's name; the parsed activity when `additional` is not set */
  activity: string;
  /** the parsed activity's type, or the new activity's when the parse has none or it is additional */
  type: IDDBActivityType;
  activationType: TActivationCost;
  condition: string;
  /** one creature at this range, or "self" */
  range: { value: string | null; special: string } | "self";
  /** a new activity beside the weapon's attack, rather than the parsed one renamed */
  additional?: boolean;
  /** damage parts replacing the parsed ones */
  damageParts?: I5eDamagePart[];
  /**
   * The effect goes on its own utility activity rather than on the damage roll, so midi-qol does not
   * apply the condition with damage it deals later, or to a creature that took none.
   */
  effectActivity?: {
    name: string;
    condition: string;
    /** the damage activity's range when it differs from the trigger's, which the utility takes */
    damageRange?: { value: string | null; special: string };
  };
  /** the healing of a heal activity */
  healing?: I5eDamagePart;
  /** how many creatures, 1 by default */
  targetCount?: string;
  /** Monsters of Drakkenheim conditions are not dnd5e statuses: a named effect describes it */
  effect?: {
    name: string;
    description: string;
    expiry?: T5eEffectExpiry;
    ac5eChanges?: IAC5eActiveEffectChangeData[];
  };
  /** a disabled transfer effect for a benefit that depends on something dnd5e cannot test */
  toggle?: IDDBEffectHint;
}

/**
 * Monsters of Drakkenheim items that inflict one of the book's own conditions (Burning, Frozen,
 * Shocked, Dazed, Valor, Jinxed) or grant it, keyed by item name through NAME_HINTS. None of those conditions
 * is a dnd5e status and the importer has no rules for them, so the activity applies a named effect
 * that describes the condition and how long it lasts; its mechanics are by hand. A condition that
 * carries damage ("Burning (3d6 Fire)") keeps DDB's damage dice on the parsed activity, to roll
 * whenever the condition deals its damage, and a separate utility applies the condition.
 */
export default class DrakkenheimConditionItem extends DDBEnricherData {

  static conditionNote = "a Monsters of Drakkenheim condition, applied by hand: see the book for its rules";

  /** the item family this record belongs to */
  get family(): string {
    const name = this.ddbParser?.originalName ?? this.data.name;
    if (name.startsWith("Frozen ")) return "Frozen Armor";
    if (name.startsWith("Dazing ")) return "Dazing Hammer";
    return name;
  }

  get trigger(): IDrakkenheimTrigger | null {
    const note = DrakkenheimConditionItem.conditionNote;
    switch (this.family) {
      case "Amulet of Incineration":
        return {
          activity: "Burning Damage (3d6 Fire)",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
          activationType: "special",
          condition: "Roll this when the Burning condition deals its damage",
          effectActivity: {
            damageRange: { value: null, special: "The burning creature" },
            name: "Burning (3d6 Fire)",
            condition: "Once per turn, when a spell you cast with a spell slot deals Fire damage: one target it dealt Fire damage gains Burning (3d6 Fire)",
          },
          range: { value: null, special: "A target of the spell" },
          effect: { name: "Burning (3d6 Fire)", description: `Burning (3d6 Fire), ${note}.` },
        };
      case "Charm of Swarms":
        return {
          activity: "Burning Damage (2d6 Necrotic)",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
          activationType: "special",
          condition: "Roll this when the Burning condition deals its damage",
          effectActivity: {
            damageRange: { value: null, special: "The burning creature" },
            name: "Burning (2d6 Necrotic)",
            condition: "An enemy within 5 feet of you scores a Critical Hit on an attack against you: it becomes Burning (2d6 Necrotic), and you have Advantage on attacks against it while it burns",
          },
          range: { value: "5", special: "The enemy that scored the Critical Hit" },
          effect: {
            name: "Burning (2d6 Necrotic)",
            description: `Burning (2d6 Necrotic), ${note}. While it burns this way, the wearer of the Charm of Swarms has Advantage on attack rolls against it.`,
            // the effect sits on the burning enemy; the roller is whoever attacks it
            ac5eChanges: [
              DDBEnricherData.ChangeHelper.ac5eChange(
                "effectOriginActor.actorUuid && actorUuid === effectOriginActor.actorUuid",
                20,
                "flags.automated-conditions-5e.grants.attack.advantage",
              ),
            ],
          },
        };
      case "Circlet of Valor":
        return {
          activity: "Grant Valor",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
          activationType: "special",
          condition: "When a spell of level 1 or higher you cast restores Hit Points to a creature",
          range: { value: null, special: "A creature the spell healed" },
          effect: { name: "Valor (1d4)", description: `Valor (1d4) until the end of the creature's next turn, ${note}.`, expiry: "targetEnd" },
        };
      case "Everhot Stew Pot":
        return {
          activity: "Serve Stew",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
          activationType: "special",
          condition: "Cooked during a Long Rest: up to three creatures who eat the stew",
          range: { value: null, special: "Creatures who eat the stew" },
          targetCount: "3",
          healing: DDBEnricherData.basicDamagePart({ bonus: "10", type: "temphp" }),
          effect: { name: "Valor (1d4)", description: `Valor (1d4) while the creature has the stew's Temporary Hit Points, ${note}. Remove this effect when they are gone.` },
        };
      case "Cold Snap Circlet":
        return {
          activity: "Freeze",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
          activationType: "special",
          condition: "Once per turn, when a spell you cast with a spell slot deals Cold damage: one target it dealt Cold damage gains the Frozen condition, whose escape DC is your spell save DC",
          range: { value: null, special: "A target of the spell" },
          effect: { name: "Frozen", description: `Frozen, ${note}. The escape DC equals the caster's spell save DC.` },
        };
      case "Electric Charge Ring":
        return {
          activity: "Shock",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
          activationType: "special",
          condition: "When a spell you cast with a spell slot deals Lightning damage: one target that failed its first saving throw against the spell is Shocked until the start of your next turn",
          range: { value: null, special: "A target of the spell" },
          effect: { name: "Shocked", description: `Shocked until the start of the caster's next turn, ${note}.`, expiry: "sourceStart" },
        };
      case "Wand of Jinxes":
        return {
          activity: "Jinx",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
          activationType: "special",
          condition: "Once per turn, when you deal damage to a creature with a Warlock cantrip",
          range: { value: null, special: "The creature the cantrip damaged" },
          effect: { name: "Jinxed (1d4)", description: `Jinxed (1d4) until the start of the wand user's next turn, ${note}.`, expiry: "sourceStart" },
        };
      case "Helm of Burning Rage":
        return {
          activity: "Burning Damage (2d4 Fire)",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
          activationType: "special",
          condition: "Roll this when the Burning condition deals its damage",
          effectActivity: {
            damageRange: { value: null, special: "The burning creature" },
            name: "Burning (2d4 Fire)",
            condition: "Once per turn while you're Raging, when you hit with a Melee weapon attack that benefited from your Reckless Attack: the target becomes Burning (2d4 Fire)",
          },
          range: { value: null, special: "The creature you hit" },
          effect: { name: "Burning (2d4 Fire)", description: `Burning (2d4 Fire), ${note}.` },
          toggle: {
            name: "Helm of Burning Rage: Raging",
            changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("fire", 20, "system.traits.dr.value")],
            options: {
              transfer: true,
              disabled: true,
              durationSeconds: null,
              expiry: null,
              description: "Resistance to Fire damage while your Rage is active. Enable this effect while you rage.",
            },
          },
        };
      case "Bracers of Arc Lightning":
        return {
          activity: "Arc Lightning",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
          activationType: "special",
          condition: "Once per turn, when you hit a creature with a ranged weapon attack: 1 charge for an extra 3d6 Lightning damage",
          effectActivity: {
            name: "Shocked",
            condition: "After Arc Lightning, if the target took its Lightning damage: it is Shocked until the start of your next turn",
          },
          range: { value: null, special: "The creature you hit" },
          effect: { name: "Shocked", description: `Shocked until the start of the wearer's next turn, ${note}. The bracers' wearer is immune to Shocked.`, expiry: "sourceStart" },
        };
      case "Wand of the Precocious Apprentice":
        return {
          activity: "Precocious Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
          activationType: "special",
          condition: "Once per turn, when a cantrip you cast while holding the wand deals damage to a creature: one target of the cantrip takes an extra 1d4 damage of the type the spell dealt",
          range: { value: null, special: "A target of the cantrip" },
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: DDBEnricherData.allDamageTypes() })],
        };
      case "Frozen Armor":
        return {
          activity: "Freeze the Attacker",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
          activationType: "reaction",
          condition: "You're hit by a melee attack: 1 charge, and the attacker makes a DC 15 Constitution saving throw or is Frozen (DC 15)",
          range: { value: null, special: "The attacker" },
          effect: { name: "Frozen (DC 15)", description: `Frozen, escape DC 15, ${note}. The armor's wearer is immune to Frozen.` },
        };
      case "Dazing Hammer":
        return {
          activity: "Daze",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
          activationType: "special",
          condition: "You score a Critical Hit with this hammer",
          range: { value: null, special: "The creature you hit" },
          additional: true,
          effect: { name: "Dazed", description: `Dazed until the start of the wielder's next turn, ${note}.`, expiry: "sourceStart" },
        };
      default:
        return null;
    }
  }

  /** The range and target of an activity reaching `range`, the trigger's by default. */
  rangeData(range = this.trigger?.range): Partial<I5eActivity> {
    if (!range) return {};
    if (range === "self") return { range: { value: null, units: "self", special: "", override: true } };
    return {
      range: { value: range.value, units: range.value ? "ft" : "spec", special: range.special, override: true },
      target: { override: true, affects: { count: this.trigger?.targetCount ?? "1", type: "creature" }, template: { contiguous: false, units: "ft", type: "" } },
    };
  }

  override get type(): IDDBActivityType | null {
    const trigger = this.trigger;
    if (!trigger || trigger.additional) return null;
    return trigger.type;
  }

  override get activity(): IDDBActivityData | null {
    const trigger = this.trigger;
    if (!trigger || trigger.additional) return null;
    return {
      name: trigger.activity,
      activationType: trigger.activationType,
      activationCondition: trigger.condition,
      overrideActivation: true,
      noeffect: !trigger.effect || Boolean(trigger.effectActivity),
      ...(trigger.damageParts ? { removeDamageParts: true, damageParts: trigger.damageParts } : {}),
      data: {
        ...this.rangeData(trigger.effectActivity?.damageRange ?? trigger.range),
        ...(trigger.healing ? { healing: trigger.healing } : {}),
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const trigger = this.trigger;
    if (trigger?.effectActivity) {
      return [
        itemProperty(trigger.effectActivity.name, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
          activationType: trigger.activationType,
          condition: trigger.effectActivity.condition,
          data: {
            ...this.rangeData(),
            duration: { value: "", units: "inst", special: "", override: true },
          },
        }),
      ];
    }
    if (!trigger?.additional) return [];
    return [
      itemProperty(trigger.activity, trigger.type, {
        activationType: trigger.activationType,
        condition: trigger.condition,
        range: { value: null, units: "spec", special: trigger.range === "self" ? "" : trigger.range.special },
        noeffect: !trigger.effect,
        data: {
          duration: { value: "", units: "inst", special: "", override: true },
          // midi runs an item's other activity on every attack hit; Daze needs a Critical Hit
          midiProperties: { otherActivityCompatible: false },
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const trigger = this.trigger;
    if (!trigger) return [];
    const effects: IDDBEffectHint[] = [];
    if (trigger.effect) {
      const expiry = trigger.effect.expiry;
      effects.push({
        name: trigger.effect.name,
        activityMatch: trigger.effectActivity?.name ?? trigger.activity,
        ...(trigger.effect.ac5eChanges ? { ac5eChanges: trigger.effect.ac5eChanges } : {}),
        options: {
          transfer: false,
          description: trigger.effect.description,
          // a pseudo expiry carries its own timing; the others last until the condition ends
          durationSeconds: null,
          ...(expiry ? { expiry } : {}),
        },
      });
    }
    if (trigger.toggle) effects.push(trigger.toggle);
    return effects;
  }

}
