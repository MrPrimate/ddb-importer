import DDBEnricherData from "../data/DDBEnricherData";
import {
  itemCast, itemFeature, itemProperty, optinSkillAdvantage, setItemCastCharges, setItemCastDetails,
  setItemCastUses, shippedItemSpellNames,
} from "./_ItemActivities";

const INSTANT = { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"];

/**
 * Book of Vile Darkness (variant, Keys from the Golden Vault). The parse made two bare Charisma saves
 * (the DC 17 alignment save on attuning, the DC 20 Evil Presence save); they are named, with the
 * book's properties beside them: circle of death (DC 20) for the book's use per dawn, then a d6 that
 * gives the use back on a 6; dominate monster on an evil target (DC 18) once per dawn; Dark Speech
 * (3d6 psychic to each non-evil creature within 15 feet, 1d12 psychic to you); 80 hours of study
 * (the ability score swap is chosen by hand) and the Mark of Darkness's Advantage on Persuasion with
 * evil creatures and Intimidation with non-evil ones (AC5e opt-ins). DDB's charmed and frightened
 * immunities are kept; Dark Lore's doubled proficiency stays in the description.
 */
export default class BookOfVileDarknessVariant extends DDBEnricherData {

  static CIRCLE = "Circle of Death";

  static DOMINATE = "Dominate Monster";

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Attunement Save",
      activationType: "special",
      activationCondition: "A non-evil creature attuning to the book: on a failure its alignment becomes neutral evil",
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { duration: INSTANT },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    const psychic = (number: number, denomination: number) => DDBEnricherData.basicDamagePart({ number, denomination, type: "psychic" });
    return [
      itemProperty("Evil Presence Save", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["cha"], formula: "20" },
        selfTarget: true,
        condition: "When you attune: on a failure the book's spirit enters your body and you become an NPC under the DM's control until it is banished",
        noeffect: true,
        data: { duration: INSTANT },
      }),
      ...(shipped.includes(BookOfVileDarknessVariant.CIRCLE) ? [] : [itemCast(BookOfVileDarknessVariant.CIRCLE, { charges: 1, dc: 20 })]),
      itemFeature("Circle of Death Recharge", {
        condition: "After casting circle of death from the book: on a 6 the property can be used again (restore the book's use), otherwise not until the next dawn",
        roll: { formula: "1d6", name: "Recharge" },
      }),
      ...(shipped.includes(BookOfVileDarknessVariant.DOMINATE) ? [] : [itemCast(BookOfVileDarknessVariant.DOMINATE, { perPeriod: "dawn", dc: 18 })]),
      itemProperty("Dark Speech", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "action",
        condition: "While carrying the book: each non-evil creature within 15 feet of you; you take Dark Speech: Recoil",
        damageParts: [psychic(3, 6)],
        template: { type: "radius", size: "15", units: "ft", count: "", contiguous: false, width: "", height: "" },
        range: { value: null, units: "self" },
        noeffect: true,
        data: { duration: INSTANT },
      }),
      itemProperty("Dark Speech: Recoil", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "Each time you use Dark Speech",
        damageParts: [psychic(1, 12)],
        selfTarget: true,
        noeffect: true,
        data: { duration: INSTANT },
      }),
      itemFeature("Study the Book", {
        activationType: "hour",
        condition: "80 hours of reading and study in all: then one ability score of your choice rises by 2 (max 24) and another falls by 2 (min 3), set by hand, and you bear the Mark of Darkness",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const when = "After your 80 hours of study";
    return [
      ...optinSkillAdvantage("Mark of Darkness: Persuasion", "per", `${when}: a Persuasion check to interact with an evil creature`, "Mark of Darkness: Advantage on Charisma (Persuasion) checks made to interact with evil creatures."),
      ...optinSkillAdvantage("Mark of Darkness: Intimidation", "itm", `${when}: an Intimidation check to interact with a non-evil creature`, "Mark of Darkness: Advantage on Charisma (Intimidation) checks made to interact with non-evil creatures."),
    ];
  }

  /** Dominate monster's own use per dawn stays spent across a re-import. */
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  /**
   * The casts, built or shipped, at the book's DCs: circle of death spends the book's use, and
   * dominate monster its own (DDB ships it spending the book's, which would block circle of death).
   */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: BookOfVileDarknessVariant.CIRCLE, charges: 1 }]);
    setItemCastUses(this.data, { limited: [BookOfVileDarknessVariant.DOMINATE] });
    setItemCastDetails(this.data, {
      [BookOfVileDarknessVariant.CIRCLE]: { dc: 20, activation: { type: "action", value: 1, condition: "While attuned; then roll the Circle of Death Recharge" } },
      [BookOfVileDarknessVariant.DOMINATE]: { dc: 18, activation: { type: "action", value: 1, condition: "While attuned and holding the book: an evil target only" } },
    });
  }

}
