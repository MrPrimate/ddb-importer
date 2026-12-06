import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow: Player's Guide Advanced Ammunition whose text changes the firing weapon's damage
 * (the arrows, bolts, paper cartridge bullets and sling bullets of each kind route here by record
 * name): a damage-type piece ("Bludgeoning", "Slashing", "Piercing", and "Whistling", which deals
 * Bludgeoning) and Blessed (Radiant) and Desecrated (Necrotic) pieces replace the weapon's damage
 * with the same dice in their own type; Incendiary adds 1d4 Fire. Blessed and Desecrated also slow a
 * creature of the listed types and take its reactions, applied from the piece's own activity after
 * the hit. The halved and extended ranges are left to the description. The replacement keeps only
 * the weapon's dice count and size: a flat bonus or a custom formula on the weapon's base damage is
 * not carried over (its magical bonus and the ability modifier are), so adjust those rolls by hand.
 */
export default class GrimHollowAdvancedAmmunition extends DDBEnricherData {

  static BLESSED = "Blessed Ammunition";

  static DESECRATED = "Desecrated Ammunition";

  /** Blessed or Desecrated, which carry a rider for some creature types. */
  get rider(): { name: string; type: string; creatures: string } | null {
    const name = this.ddbParser.originalName ?? this.data.name;
    if ((/\bBlessed\b/).test(name)) {
      return { name: GrimHollowAdvancedAmmunition.BLESSED, type: "radiant", creatures: "Fiend, Fey, or Undead" };
    }
    if ((/\bDesecrated\b/).test(name)) {
      return { name: GrimHollowAdvancedAmmunition.DESECRATED, type: "necrotic", creatures: "Celestial, Humanoid, or Plant" };
    }
    return null;
  }

  /** The damage type the piece deals in place of the weapon's. */
  get replacementType(): string | null {
    if (this.rider) return this.rider.type;
    const name = this.ddbParser.originalName ?? this.data.name;
    if ((/\b(?:Bludgeoning|Whistling)\b/).test(name)) return "bludgeoning";
    if ((/\bSlashing\b/).test(name)) return "slashing";
    if ((/\bPiercing\b/).test(name)) return "piercing";
    return null;
  }

  get incendiary(): boolean {
    return (/\bIncendiary\b/).test(this.ddbParser.originalName ?? this.data.name);
  }

  override get activity(): IDDBActivityData | null {
    const rider = this.rider;
    if (!rider) return null;
    return {
      name: `${rider.name}: Hit`,
      activationType: "special",
      activationCondition: `You hit a ${rider.creatures} with the ammunition`,
      targetType: "creature",
      data: {
        range: { value: null, units: "spec", special: "The creature hit", override: true },
        duration: { value: "", units: "spec", special: "Until the end of its next turn", override: true },
        // only some creature types qualify, which midi cannot check, so it must not fire the rider
        // on every hit with the ammunition
        midiProperties: { otherActivityCompatible: false },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const rider = this.rider;
    if (!rider) return [];
    return [
      {
        name: `${rider.name}: Slowed`,
        activityMatch: `${rider.name}: Hit`,
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "targetEnd",
          description: "Your Speed is reduced by 10 feet until the end of your next turn.",
        },
        changes: [DDBEnricherData.ChangeHelper.movementBonusChange("-10")],
      },
      {
        name: `${rider.name}: No Reactions`,
        activityMatch: `${rider.name}: Hit`,
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "targetStart",
          description: "You can't take Reactions until the start of your next turn.",
        },
        midiChanges: [DDBEnricherData.ChangeHelper.midiNoReactionsChange()],
        ac5eChanges: [DDBEnricherData.ChangeHelper.ac5eNoReactionsChange()],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    const type = this.replacementType;
    if (type) {
      // The weapon's own dice in the piece's type. Written as a dice expression so dnd5e sees a
      // die and adds the ability modifier itself (or leaves a positive one off an offhand attack);
      // a bare "@item.damage.base.formula" reads as a flat value and would get no modifier.
      return {
        data: {
          system: {
            damage: {
              base: DDBEnricherData.basicDamagePart({
                customFormula: "(@item.damage.base.number)d(@item.damage.base.denomination)",
                types: [type],
              }),
              replace: true,
            },
          },
        },
      };
    }
    if (this.incendiary) {
      return {
        data: {
          system: {
            damage: {
              base: DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["fire"] }),
              replace: false,
            },
          },
        },
      };
    }
    return {};
  }

}
