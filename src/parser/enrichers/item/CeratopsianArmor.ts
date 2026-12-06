import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";

/**
 * Ceratopsian armours (Dr Dhrolin's Dictionary of Dinosaurs), one record per armour and rarity:
 * DDB's +1 or +2 stands. After moving at least 20 feet straight toward a creature and ending within
 * 5 feet of it, a Bonus Action strike deals bludgeoning and piercing damage each equal to your
 * Proficiency Bonus, then you and the creature make contested Strength checks; if you win it is
 * knocked Prone (the effect on the contest, applied on a win). DDB's parse was an empty Bonus
 * Action. DDB's unsuffixed "Ceratopsian Plate" root (+1 or +2, a medium armour with no AC) reads as
 * the Rare plate, the lowest tier.
 */
export default class CeratopsianArmor extends DDBEnricherData {

  static CHARGE = "Horned Charge";

  static CONTEST = "Contested Strength";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: CeratopsianArmor.CHARGE,
      activationType: "bonus",
      activationCondition: "You moved at least 20 feet in a straight line toward the creature and ended within 5 feet of it. Then make the contested Strength check: if you win, it is knocked Prone",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: { value: "5", units: "ft", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
        damage: {
          includeBase: false,
          parts: [
            DDBEnricherData.basicDamagePart({ customFormula: "@prof", types: ["bludgeoning"] }),
            DDBEnricherData.basicDamagePart({ customFormula: "@prof", types: ["piercing"] }),
          ],
        },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    // the wearer's check, aimed at the struck creature so the Prone effect can be applied to it
    const contest = itemCheck(CeratopsianArmor.CONTEST, {
      ability: "str",
      dc: "",
      activationType: "special",
      condition: "After a Horned Charge: the struck creature rolls this Strength check and you roll a Strength check from your sheet; if you win, it is knocked Prone",
    });
    const overrides = contest.overrides ?? {};
    contest.overrides = {
      ...overrides,
      noeffect: false,
      data: { ...overrides.data, range: { value: "5", units: "ft", special: "", override: true } },
    };
    return [contest];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Knocked Prone",
      activityMatch: CeratopsianArmor.CONTEST,
      statuses: ["Prone"],
      options: { transfer: false, durationSeconds: null, expiry: null, description: "Knocked Prone by a Horned Charge: apply to the struck creature only if the charger wins the contested Strength check." },
    }];
  }

  override get override(): IDDBOverrideData | null {
    if ((this.ddbParser?.originalName ?? this.data.name) !== "Ceratopsian Plate") return null;
    return {
      data: {
        system: {
          type: { value: "heavy", baseItem: "plate" },
          armor: { value: 18, magicalBonus: 1, dex: 0 },
          strength: 15,
          weight: { value: 65, units: "lb" },
          properties: ["stealthDisadvantage", "mgc"],
        },
      },
    };
  }

}
