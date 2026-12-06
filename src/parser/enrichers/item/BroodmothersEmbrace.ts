import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal, itemProperty } from "./_ItemActivities";
import { rarityAtLeast, rarityValue } from "./_RarityTier";

/**
 * Broodmother's Embrace (Heliana's Guide to Monster Hunting: Part 1): DDB's swimming speed stands, and
 * the Legendary coat adds Advantage on Initiative while you aren't Blinded. Tentacle Lash is a melee
 * spell attack (+7, +8 or +9, reach 10, 15 or 20 feet, 3d8 to 5d8 bludgeoning) with a Strength save
 * against Prone for a creature small enough (DC 15 to 17). Chrysalis, the coat's dawn use, gives 20,
 * 40 or 60 Temporary Hit Points and holds you encased (Speed 0, no actions but to emerge) for up to a
 * minute, healing 2d6, 4d6 or 6d6 at the start of each turn. DDB's parse spent the dawn use on the
 * lash. Its unsuffixed record reads as Rare.
 */
export default class BroodmothersEmbrace extends DDBEnricherData {

  static LASH = "Tentacle Lash";

  static PRONE = "Tentacle Lash: Knock Prone";

  static CHRYSALIS = "Chrysalis";

  get recordName(): string {
    return this.ddbParser?.originalName ?? this.name;
  }

  tier<T>(values: { rare: T; "very rare": T; legendary: T }): T {
    return rarityValue(this.recordName, values);
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    const reach = this.tier({ rare: "10", "very rare": "15", legendary: "20" });
    const dice = this.tier({ rare: 3, "very rare": 4, legendary: 5 });
    return {
      name: BroodmothersEmbrace.LASH,
      activationType: "action",
      activationCondition: `A creature within ${reach} feet of you`,
      overrideActivation: true,
      flatAttack: this.tier({ rare: "7", "very rare": "8", legendary: "9" }),
      noConsumeTargets: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      noeffect: true,
      data: {
        attack: { ability: "none", type: { value: "melee", classification: "spell" } },
        visibility: { requireMagic: true },
        range: { value: reach, units: "ft", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
        damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: dice, denomination: 8, types: ["bludgeoning"] })] },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const size = this.tier({ rare: "Medium", "very rare": "Large", legendary: "Large" });
    const regen = this.tier({ rare: 2, "very rare": 4, legendary: 6 });
    const cap = this.tier({ rare: "30", "very rare": "60", legendary: "90" });
    return [
      itemProperty(BroodmothersEmbrace.PRONE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str"], formula: this.tier({ rare: "15", "very rare": "16", legendary: "17" }) },
        condition: `Tentacle Lash hits a ${size} or smaller creature`,
        range: { value: this.tier({ rare: "10", "very rare": "15", legendary: "20" }), units: "ft" },
      }),
      itemHeal(BroodmothersEmbrace.CHRYSALIS, DDBEnricherData.basicDamagePart({ bonus: this.tier({ rare: "20", "very rare": "40", legendary: "60" }), types: ["temphp"] }), {
        activationType: "action",
        condition: "The coat encases you. It ends when the Temporary Hit Points are lost, after 1 minute, or when you emerge as an action",
        selfTarget: true,
        charges: "1",
        noeffect: false,
        data: { duration: { value: "1", units: "minute", special: "", override: true } },
      }),
      itemHeal("Chrysalis: Regeneration", DDBEnricherData.basicDamagePart({ number: regen, denomination: 6, types: ["healing"] }), {
        condition: `The start of each of your turns while encased, up to ${cap} hit points in all`,
        selfTarget: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Prone",
        activityMatch: BroodmothersEmbrace.PRONE,
        statuses: ["Prone"],
        options: { transfer: false, durationSeconds: null, expiry: null },
      },
      {
        name: "Encased in a Chrysalis",
        activityMatch: BroodmothersEmbrace.CHRYSALIS,
        options: {
          transfer: false,
          description: "Your speed is 0 and you can't take actions or reactions except the action to emerge. You regain hit points at the start of each of your turns (Chrysalis: Regeneration). Ends when the Temporary Hit Points are lost, after 1 minute, or when you emerge.",
        },
        changes: [helper.movementMultiplierChange("0", 20)],
      },
      ...(rarityAtLeast(this.recordName, "legendary", "rare")
        ? [{
          name: "Broodmother's Embrace: Peripheral Vision",
          options: { transfer: true, description: "Advantage on Initiative rolls while you aren't Blinded." },
          changes: [{
            ...helper.overrideChange("1", 20, "flags.dnd5e.initiativeAdv"),
            conditions: helper.conditions(helper.notStatusFilter("blinded")),
          }],
        }]
        : []),
    ];
  }

}
