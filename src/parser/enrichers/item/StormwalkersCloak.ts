import DDBEnricherData from "../data/DDBEnricherData";
import { removeItemSpellCasts } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Stormwalker's Cloak (D&D Beyond Drops): resistance to Lightning and Thunder (DDB's), and 3 charges
 * back at dawn, one per hellish rebuke (DC 13) dealing your choice of Lightning or Thunder instead of
 * Fire. A cast cannot change the spell's damage type (the roll dialog only offers the spell's Fire),
 * so Shocking Feedback is the rebuke as a save activity: a Reaction against a creature within 60 feet
 * that damaged you, DC 13 Dexterity, 2d10 Lightning or Thunder, half on a success, spending a charge.
 * DDB's cast and the parsed utility, which also spent a charge, are dropped.
 */
export default class StormwalkersCloak extends DDBEnricherData {

  static FEEDBACK = "Shocking Feedback";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: StormwalkersCloak.FEEDBACK, type: DDBEnricherData.ACTIVITY_TYPES.SAVE },
        build: {
          generateActivation: true,
          generateConsumption: false,
          generateSave: true,
          generateDamage: true,
          generateTarget: true,
          generateRange: true,
          saveOverride: { ability: ["dex"], dc: { calculation: "", formula: "13" } },
          activationOverride: { type: "reaction", value: 1, condition: "When a creature you can see within 60 feet damages you (hellish rebuke from the cloak)" },
          damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: ["lightning", "thunder"] })],
          targetOverride: { override: true, affects: { type: "creature", count: "1" } },
          rangeOverride: { override: true, value: "60", units: "ft", special: "" },
        },
        overrides: {
          addItemConsume: true,
          itemConsumeValue: "1",
          noTemplate: true,
          data: {
            damage: { onSave: "half" },
            duration: instantDuration(),
          },
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    removeItemSpellCasts(this);
  }

}
