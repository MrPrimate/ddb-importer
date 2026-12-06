import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty, itemUses, optinCheckAdvantage, setItemCastCharges } from "./_ItemActivities";
import { rarityAtLeast, rarityValue } from "./_RarityTier";

/**
 * Robes of Beaurêve (Heliana's Guide to Monster Hunting: Part 1): 3 charges, all back at dawn (Legendary
 * 9, 1d6 + 3). Incorporeality spends a charge as a Bonus Action: Resistance to nonmagical bludgeoning,
 * piercing and slashing until the start of your next turn, moving through creatures and objects,
 * and 1d10 force per 5 feet if shunted out (Shunted). DDB's casts (daydream, sleep, dreamwalk; dream
 * and astral projection at Legendary) spend charges equal to the spell's level, more when cast
 * higher, at DC 15 (17). Legendary also speaks Deep Speech, with an AC5e opt-in for Advantage on
 * Charisma checks with aberrations. Sleepwalker is described. DDB's unsuffixed record reads as Rare.
 */
export default class RobesOfBeaureve extends DDBEnricherData {

  static INCORPOREAL = "Incorporeality";

  static SPELL_LEVELS: Record<string, number> = {
    "Daydream": 1,
    "Sleep": 1,
    "Dreamwalk": 2,
    "Dream": 5,
    "Astral Projection": 9,
  };

  get recordName(): string {
    return this.ddbParser?.originalName ?? this.name;
  }

  get legendary(): boolean {
    return rarityAtLeast(this.recordName, "legendary", "rare");
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: RobesOfBeaureve.INCORPOREAL,
      activationType: "bonus",
      activationCondition: "Until the start of your next turn you can move through creatures and objects as difficult terrain",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: { value: "", units: "spec", special: "Until the start of your next turn", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Shunted", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["force"] })],
        condition: "You end your turn inside a creature or object while incorporeal: you are shunted to the nearest unoccupied space, taking the damage for every 5 feet moved",
        selfTarget: true,
        noeffect: true,
      }),
      itemFeature("Sleepwalker", {
        condition: "You can't be put to sleep against your will. Falling into a nonmagical sleep in the robes, name one intention: you can do light activity towards it while asleep and still finish a long rest",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const result: IDDBEffectHint[] = [{
      name: "Incorporeal",
      activityMatch: RobesOfBeaureve.INCORPOREAL,
      options: {
        transfer: false,
        expiry: "turnStart",
        description: "Resistance to bludgeoning, piercing and slashing damage from nonmagical attacks (the effect resists all of it, so by hand the robe does not halve magical attacks or falling damage; other resistances, such as Rage, still apply); you can move through other creatures and objects as if they were difficult terrain.",
      },
      // a magical bypass on the actor would also strip resistances from other sources (Rage), so the
      // nonmagical limit is left to the table
      changes: ["bludgeoning", "piercing", "slashing"].map((type) => helper.damageResistanceChange(type)),
    }];
    if (this.legendary) {
      // Deep Speech is DDB's own transfer effect on the Legendary record
      result.push(
        ...optinCheckAdvantage("Language of the Anomalies", ["cha"], "A Charisma check made to interact with an aberration", "Advantage on Charisma checks made to interact with aberrations."),
      );
    }
    return result;
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, rarityValue(this.recordName, { rare: "3", legendary: "9" }), [
      this.legendary
        ? { period: "dawn", type: "formula", formula: "1d6 + 3" }
        : { period: "dawn", type: "recoverAll", formula: "" },
    ]);
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    const dc = this.legendary ? 17 : 15;
    setItemCastCharges(data, Object.entries(RobesOfBeaureve.SPELL_LEVELS).map(([spell, charges]) => ({ spell, charges, dc })));
    // each level above the spell's own costs another charge
    for (const activity of Object.values(data.system?.activities ?? {})) {
      if (activity.type !== "cast") continue;
      foundry.utils.setProperty(activity, "consumption.scaling", { allowed: true, max: "" });
      for (const target of activity.consumption?.targets ?? []) {
        target.scaling = { mode: "amount", formula: "1" };
      }
    }
  }

}
