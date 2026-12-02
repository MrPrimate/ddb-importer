import DDBEnricherData from "../data/DDBEnricherData";
import { artifactStage, dropCastFallback, itemCast, itemFeature, itemUses, moveItemUseToCast, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Kiss of the Changebringer, a Vestige of Divergence (Tal'Dorei Campaign Setting Reborn; Dormant,
 * Awakened, Exalted, the unsuffixed record carrying the exalted text): +1, +2 or +3 to saving throws
 * and immunity to Grappled; awakened adds Restrained, exalted Paralyzed and Petrified. Awakened: blink
 * on yourself as an action, once per long rest (its own use). Exalted: roll an additional d20 for an
 * attack roll, ability check or saving throw before the outcome and choose which to use, once per
 * short or long rest (the item's use; with AC5e an Advantage opt-in spending it). The unsuffixed
 * record's save bonus was 0, so the effects are rebuilt per stage. When the spell is not in the
 * compendium a Cast Blink utility stands in: the awakened record's parsed utility on the item's use,
 * the exalted one's on a long-rest use of its own.
 */
export default class KissOfTheChangebringer extends DDBEnricherData {

  static SPELL = "Blink";

  static FALLBACK = "Cast Blink";

  get stage(): number {
    return artifactStage(this.ddbParser?.originalName ?? this.name);
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return this.stage >= 2 ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : null;
  }

  override get activity(): IDDBActivityData {
    if (this.stage < 1) return {};
    if (this.stage === 1) {
      return {
        name: KissOfTheChangebringer.FALLBACK,
        activationType: "action",
        activationCondition: "Cast blink on yourself",
        addItemConsume: true,
      };
    }
    return {
      name: "Changebringer's Fortune",
      activationType: "special",
      activationCondition: "You make an attack roll, ability check or saving throw: before the outcome is known, roll an additional d20 and choose which to use",
      addItemConsume: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stage < 1) return [];
    return [
      // the exalted amulet's use is the extra d20's, so its blink fallback keeps a use of its own
      ...(this.stage >= 2
        ? [itemFeature(KissOfTheChangebringer.FALLBACK, { activationType: "action", condition: "Cast blink on yourself", period: "lr" })]
        : []),
      ...(shippedItemSpellNames(this).includes(KissOfTheChangebringer.SPELL) ? [] : [itemCast(KissOfTheChangebringer.SPELL, { perPeriod: "lr" })]),
    ];
  }

  override async cleanup(): Promise<void> {
    if (this.stage < 1) return;
    setItemCastUses(this.data, { limited: [KissOfTheChangebringer.SPELL], period: "lr" });
    setItemCastDetails(this.data, {
      [KissOfTheChangebringer.SPELL]: {
        activation: { type: "action", value: 1, condition: "On yourself only" },
        range: { value: "", units: "self" },
        target: {
          prompt: false,
          affects: { count: "", type: "self", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        } as Omit<I5eActivityTarget, "override">,
      },
    });
    dropCastFallback(this, KissOfTheChangebringer.SPELL, KissOfTheChangebringer.FALLBACK);
    // the awakened amulet's one use is blink's; the exalted amulet keeps its use for the extra d20
    if (this.stage === 1) moveItemUseToCast(this, KissOfTheChangebringer.SPELL);
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const conditions = ["grappled", ...(this.stage >= 1 ? ["restrained"] : []), ...(this.stage >= 2 ? ["paralyzed", "petrified"] : [])];
    const fortune = "optin; usesCount=Item." + helper.SELF_IDENTIFIER + "; name=Changebringer's Fortune; description=Roll an additional d20 and use either";
    return [
      {
        name: "Kiss of the Changebringer",
        changes: [
          helper.addChange(`${this.stage + 1}`, 20, "system.rolls.ability.save.bonus"),
          ...conditions.map((condition) => helper.conditionImmunityChange(condition)),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: `+${this.stage + 1} bonus to saving throws, and immunity to the ${conditions.map((c) => c.charAt(0).toUpperCase() + c.slice(1)).join(", ")} condition${conditions.length > 1 ? "s" : ""}.`,
        },
      },
      ...(this.stage >= 2
        ? [{
          name: "Kiss of the Changebringer: Fortune",
          ac5eOnly: true,
          options: { transfer: true, durationSeconds: null, expiry: null, description: "Once per short or long rest, roll an additional d20 for an attack roll, ability check or saving throw and use either." },
          ac5eChanges: ["attack", "check", "save"].map((roll) =>
            helper.ac5eChange(fortune, 20, `flags.automated-conditions-5e.${roll}.advantage`),
          ),
        }]
        : []),
    ];
  }

  override get override(): IDDBOverrideData {
    if (this.stage < 1) return { retainActivityUseSpent: true };
    return {
      ...itemUses(this, "1", [{ period: this.stage >= 2 ? "sr" : "lr", type: "recoverAll", formula: "" }]),
      retainActivityUseSpent: true,
    };
  }

}
