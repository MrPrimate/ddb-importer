import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityRoll, feetRange } from "../data/ActivityShapes";

/**
 * The Seals of Drakkenheim (Dungeons of Drakkenheim) share Crown Authority: as an action the bearer
 * presents the seal to rebuke the city's guardian constructs, an opposed Charisma check against
 * each wall gargoyle or tower dragon within 30 feet that can see or hear them (the bearer's check
 * is the roll; each guardian rolls its own). A guardian that loses is rebuked for 1 minute or until
 * it takes damage. The guardians' truce and the one-seal attunement limit are left to the
 * description. Each seal lists its own features in `sealActivities` and `sealEffects`; DDB's
 * parsed utility only describes the rebuke, so it is replaced unless the seal is a weapon.
 */
export default abstract class SealOfDrakkenheim extends DDBEnricherData {

  static REBUKE = "Rebuke Guardians";

  get sealActivities(): IDDBAdditionalActivity[] {
    return [];
  }

  get sealEffects(): IDDBEffectHint[] {
    return [];
  }

  override get stopDefaultActivity(): boolean {
    return this.data.type !== "weapon";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...this.sealActivities,
      itemFeature(SealOfDrakkenheim.REBUKE, {
        activationType: "action",
        condition: "Present the seal: an opposed Charisma check against each wall gargoyle or tower dragon that can see or hear you; a guardian that wins is immune to your rebuke for 24 hours",
        range: feetRange("30"),
        targetCreature: true,
        targetCount: "",
        roll: activityRoll({ formula: "1d20 + @abilities.cha.mod", name: "Charisma Check" }),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...this.sealEffects,
      {
        name: "Rebuked",
        activityMatch: SealOfDrakkenheim.REBUKE,
        statuses: ["Incapacitated"],
        changes: [DDBEnricherData.ChangeHelper.movementMultiplierChange("0", 90)],
        daeSpecialDurations: ["isDamaged"],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Rebuked for 1 minute or until it takes any damage: it doesn't move, and can't take actions or reactions.",
        },
      },
    ];
  }

}
