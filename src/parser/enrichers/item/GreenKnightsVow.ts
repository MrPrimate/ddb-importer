import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast, itemCastSpellName, itemFeature, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Green Knight's Vow (The Griffon's Saddlebag: Book Two): 7 charges, all back at dawn (DDB's).
 * "Brace Yourselves!": a bonus action and 2 charges give a creature you can see within 30 feet half
 * cover from a following spectral shield until the end of your next turn; each further charge
 * shields one more creature (consumption scaling, one target per step). "Press the Assault!": when
 * you make an opportunity attack, each charge lets one creature of your choice within 60 feet that
 * can see or hear you use its reaction to make one weapon attack. "You Will Burn!": hellish rebuke
 * (save DC 15) at 3rd level for 1 charge, one level higher per further charge (the cast's
 * consumption scaling). The flaw and the zealotry after 24 hours attuned are roleplay.
 */
export default class GreenKnightsVow extends DDBEnricherData {

  static BRACE = "Brace Yourselves!";
  static SPELL = "Hellish Rebuke";

  override get activity(): IDDBActivityData {
    return {
      name: GreenKnightsVow.BRACE,
      activationType: "bonus",
      activationCondition: "A spectral shield follows each creature you can see; one creature for 2 charges, one more for each additional charge",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "2",
      addScalingMode: "amount",
      addScalingFormula: "1",
      // the dialog's scaling value counts the base step: 2 charges at 1, all 7 at 6
      addConsumptionScalingMax: "6",
      noTemplate: true,
      data: {
        range: { value: "30", units: "ft", special: "", override: true },
        target: { override: true, affects: { type: "creature", count: "", choice: false, special: "One creature for 2 charges, and a different creature for each additional charge" }, template: { type: "", size: "", units: "ft", count: "", contiguous: false } },
        duration: { value: "", units: "spec", special: "Until the end of your next turn", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const pressAssault = itemFeature("Press the Assault!", {
      condition: "When you make an opportunity attack: for each charge, one creature of your choice within 60 feet that can see or hear you can use its reaction to make one weapon attack",
      charges: "1",
      range: { value: "60", units: "ft" },
      targetCreature: true,
    });
    foundry.utils.mergeObject(pressAssault.overrides ?? {}, { addScalingMode: "amount", addScalingFormula: "1", addConsumptionScalingMax: "7" });
    foundry.utils.setProperty(pressAssault, "build.targetOverride.affects", { count: "", type: "creature", choice: false, special: "One creature for each charge spent" });
    return [
      pressAssault,
      ...castFallbacks([{ spell: GreenKnightsVow.SPELL, charges: 1, dc: 15, activationType: "reaction", condition: "3rd level, one level higher for each additional charge" }])
        .map((fallback) => {
          foundry.utils.mergeObject(fallback.overrides ?? {}, { addScalingMode: "amount", addScalingFormula: "", addConsumptionScalingMax: "7" });
          return fallback;
        }),
      ...(shippedItemSpellNames(this).includes(GreenKnightsVow.SPELL) ? [] : [itemCast(GreenKnightsVow.SPELL, { charges: 1, dc: 15, level: 3 })]),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Green Knight's Vow: Spectral Shield",
        activityMatch: GreenKnightsVow.BRACE,
        statuses: ["coverHalf"],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceEnd",
          description: "A large spectral shield follows the creature, giving it half cover until the end of the bracers' wearer's next turn.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    dropCastFallbacks(this, [GreenKnightsVow.SPELL]);
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      if (activity.type !== "cast" || itemCastSpellName(activity) !== GreenKnightsVow.SPELL) continue;
      // dnd5e counts a linked cast's scaling from the spell's own 1st level, so the 3rd-level cast
      // already scales by 2: -1 + 2 = 1 charge at 3rd level, up to 7 at 9th
      foundry.utils.setProperty(activity, "consumption.targets", [
        { type: "itemUses", target: "", value: "-1", scaling: { mode: "amount", formula: "1" } },
      ]);
      // 1 charge for 3rd level up to all 7 for 9th
      foundry.utils.setProperty(activity, "consumption.scaling", { allowed: true, max: "7" });
      activity.uses = { spent: 0, max: "", recovery: [] };
    }
    setItemCastDetails(this.data, { [GreenKnightsVow.SPELL]: { level: 3, dc: 15 } });
  }

}
