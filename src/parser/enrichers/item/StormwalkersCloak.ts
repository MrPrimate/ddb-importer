import DDBEnricherData from "../data/DDBEnricherData";
import { removeItemSpellCasts } from "./_ItemActivities";
import { activitySave, damagePatch, feetRange, instantDuration, reactionActivation, targetPatch } from "../data/ActivityShapes";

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
          saveOverride: activitySave({ ability: ["dex"], dc: "13" }),
          activationOverride: reactionActivation("When a creature you can see within 60 feet damages you (hellish rebuke from the cloak)"),
          damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: ["lightning", "thunder"] })],
          targetOverride: targetPatch({ type: "creature", count: "1", override: true }),
          rangeOverride: feetRange("60"),
        },
        overrides: {
          addItemConsume: true,
          itemConsumeValue: "1",
          noTemplate: true,
          data: {
            damage: damagePatch({ onSave: "half" }),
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
