import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemUses } from "./_ItemActivities";

interface IPaintedStone {
  /** what the stone does, for its effect */
  description: string;
  duration: { value: string; units: TDurationUnit };
  type?: IDDBActivityType;
  data?: Partial<I5eActivity>;
  build?: IDDBActivityBuild;
}

/**
 * Painted Stones (Tales from the Shadows), one record per colour: a bonus action spends the stone's
 * one charge for its colour's effect, and only one stone can affect a creature at a time. The stone
 * keeps no magic once spent, but is not destroyed. The family root is not munched.
 * - Puce: weapon attacks deal extra fire damage equal to twice your proficiency bonus (1 minute).
 * - Indigo: invisible for 1 minute, until you attack or cast a spell.
 * - Violet: you and one willing creature within 30 feet are immune to Frightened and Charmed.
 * - Slate: attacks against you have Disadvantage (AC5e).
 * - Mustard: two of enhance ability's benefits for 1 hour, no concentration (one effect per benefit,
 *   and Bear's Endurance's 2d6 temporary hit points as its own activity).
 * - Juniper: a shield of five times your proficiency bonus, as temporary hit points, with a 1-minute
 *   marker to clear what is left of them (dnd5e temporary hit points never expire).
 * - Umber: for 1 minute, a reaction spike that hits a creature within 60 feet for force damage equal
 *   to your proficiency bonus.
 * - Bone: for 1 minute, regain hit points equal to your proficiency bonus each time you damage a
 *   creature with a weapon or spell attack.
 */
export default class PaintedStones extends DDBEnricherData {

  static ACTIVATE = "Expend the Stone";
  static CONDITION = "Only one stone can affect a creature at a time; a stone taken from the Whispering Plains loses its magic";

  static STONES: Record<string, IPaintedStone> = {
    Puce: {
      description: "Your weapon attacks deal additional fire damage equal to twice your proficiency bonus.",
      duration: { value: "1", units: "minute" },
    },
    Indigo: {
      description: "You are invisible. The effect ends if you attack or cast a spell: remove it then (it ends by itself only with DAE and midi-qol).",
      duration: { value: "1", units: "minute" },
    },
    Violet: {
      description: "Immune to the Frightened and Charmed conditions.",
      duration: { value: "1", units: "minute" },
      build: {
        rangeOverride: { override: true, value: "30", units: "ft", special: "" },
        targetOverride: { override: true, affects: { type: "creature", count: "2", choice: false, special: "You and one willing creature you can see" }, template: {} } as IDDBActivityBuild["targetOverride"],
      },
    },
    Slate: {
      description: "All attacks against you are made with Disadvantage.",
      duration: { value: "1", units: "minute" },
    },
    Mustard: {
      description: "Two of the enhance ability spell's benefits, without concentration.",
      duration: { value: "1", units: "hour" },
    },
    Juniper: {
      description: "A magical shield whose hit points, five times your proficiency bonus, are lost before your own. When this effect ends, remove any of the shield's temporary hit points that remain.",
      duration: { value: "1", units: "minute" },
      type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
      data: {
        healing: DDBEnricherData.basicDamagePart({ customFormula: "5 * @prof", types: ["temphp"] }),
      },
    },
    Umber: {
      description: "You can use your reaction to fling a magical spike at a creature you can see within 60 feet, which hits for force damage equal to your proficiency bonus.",
      duration: { value: "1", units: "minute" },
    },
    Bone: {
      description: "Each time you damage a creature with a weapon or spell attack, you regain hit points equal to your proficiency bonus.",
      duration: { value: "1", units: "minute" },
    },
  };

  static BEARS_ENDURANCE = "Bear's Endurance";

  // 2014 enhance ability's benefits; Bear's Endurance's temporary hit points are its own activity
  static ENHANCEMENTS = [
    { name: "Bull's Strength", ability: "str", extra: " Your carrying capacity doubles." },
    { name: "Bear's Endurance", ability: "con", extra: "" },
    { name: "Cat's Grace", ability: "dex", extra: " You take no damage from falling 20 feet or less if you aren't incapacitated." },
    { name: "Fox's Cunning", ability: "int", extra: "" },
    { name: "Owl's Wisdom", ability: "wis", extra: "" },
    { name: "Eagle's Splendor", ability: "cha", extra: "" },
  ];

  get colour(): string | undefined {
    return (/^Painted (\w+) Stone$/).exec(this.ddbParser?.originalName ?? this.name)?.[1];
  }

  get stone(): IPaintedStone | undefined {
    return this.colour ? PaintedStones.STONES[this.colour] : undefined;
  }

  override get type(): IDDBActivityType | null {
    if (!this.stone) return null;
    return this.stone.type ?? DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData | null {
    const stone = this.stone;
    if (!stone) return null;
    return {
      name: PaintedStones.ACTIVATE,
      activationType: "bonus",
      activationCondition: PaintedStones.CONDITION,
      overrideActivation: true,
      addItemConsume: true,
      ...(stone.build ? {} : { targetSelf: true, rangeSelf: true }),
      ...(stone.build?.rangeOverride ? { overrideRange: true } : {}),
      ...(stone.build?.targetOverride ? { overrideTarget: true } : {}),
      data: {
        ...(stone.data ?? {}),
        ...(stone.build?.rangeOverride ? { range: stone.build.rangeOverride } : {}),
        ...(stone.build?.targetOverride ? { target: stone.build.targetOverride } : {}),
        duration: { ...stone.duration, special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    switch (this.colour) {
      case "Umber":
        return [
          itemActivity("Magical Spike", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
            data: {
              damage: { parts: [DDBEnricherData.basicDamagePart({ customFormula: "@prof", types: ["force"] })] },
              duration: { value: "", units: "inst", special: "", override: true },
            },
          }, {
            activationOverride: { type: "reaction", value: 1, condition: "While the umber stone's effect lasts; the spike hits automatically" },
            rangeOverride: { override: true, value: "60", units: "ft", special: "" },
            targetOverride: { override: true, affects: { type: "creature", count: "1", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
          }),
        ];
      case "Mustard":
        return [
          itemActivity(PaintedStones.BEARS_ENDURANCE, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
            data: {
              healing: DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["temphp"], scalingMode: "none" }),
              duration: { value: "", units: "inst", special: "", override: true },
            },
          }, {
            activationOverride: { type: "special", value: null, condition: "When you choose Bear's Endurance as one of the mustard stone's two benefits" },
          }),
        ];
      case "Bone":
        return [
          itemActivity("Life Drain", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
            data: {
              healing: DDBEnricherData.basicDamagePart({ customFormula: "@prof", types: ["healing"] }),
              duration: { value: "", units: "inst", special: "", override: true },
            },
          }, {
            activationOverride: { type: "special", value: null, condition: "While the bone stone's effect lasts, each time you damage a creature with a weapon or spell attack" },
          }),
        ];
      default:
        return [];
    }
  }

  override get effects(): IDDBEffectHint[] {
    const stone = this.stone;
    if (!stone) return [];
    const helper = DDBEnricherData.ChangeHelper;
    const seconds = stone.duration.units === "hour" ? 3600 : 60;
    const base = (name: string, description: string): IDDBEffectHint => ({
      name,
      activityMatch: PaintedStones.ACTIVATE,
      options: { transfer: false, durationSeconds: seconds, description },
    });
    switch (this.colour) {
      case "Puce":
        return [{
          ...base("Painted Puce Stone: Evocation", stone.description),
          changes: [helper.ruleBonusChange("damage", "(2 * @prof)[fire]", { conditions: helper.WEAPON_ATTACK_FILTER })],
        }];
      case "Indigo":
        return [{
          ...base("Painted Indigo Stone: Illusion", stone.description),
          statuses: ["invisible"],
          daeSpecialDurations: ["1Attack", "1Spell"],
        }];
      case "Violet":
        return [{
          ...base("Painted Violet Stone: Enchantment", stone.description),
          changes: ["frightened", "charmed"].map((condition) => helper.conditionImmunityChange(condition)),
        }];
      case "Slate":
        return [{
          ...base("Painted Slate Stone: Divination", stone.description),
          ac5eChanges: [helper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.disadvantage")],
          midiChanges: [helper.unsignedAddChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.all")],
        }];
      case "Mustard":
        // the user applies two of these
        return PaintedStones.ENHANCEMENTS.map((enhancement) => ({
          ...base(`Painted Mustard Stone: ${enhancement.name}`, `Advantage on ${CONFIG.DND5E.abilities[enhancement.ability].label} checks.${enhancement.extra} Apply two of the six benefits.${enhancement.ability === "con" ? " When this ends, remove any of Bear's Endurance's temporary hit points that remain." : ""}`),
          changes: [
            helper.advantageAbilityCheckChange(enhancement.ability),
            ...(enhancement.ability === "str" ? [helper.unsignedAddChange("true", 20, "flags.dnd5e.powerfulBuild")] : []),
          ],
        }));
      case "Juniper":
        return [base("Painted Juniper Stone: Shield", stone.description)];
      default:
        return [base(`Painted ${this.colour} Stone: Active`, stone.description)];
    }
  }

  override get override(): IDDBOverrideData | null {
    if (!this.stone) return null;
    // DDB sends the stones no limited use, so on a character import this is their only charge
    return itemUses(this, "1");
  }

}
