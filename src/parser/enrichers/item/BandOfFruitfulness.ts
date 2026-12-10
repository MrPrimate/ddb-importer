import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Band of Fruitfulness (Humblewood Tales): spend 1 to 6 of its charges (DDB's 6, 2 at dawn) to set a
 * feast for up to 5 creatures, 10 minutes of feasting per charge. Feasting the whole time heals 5d8;
 * the larger feasts add more, which Feast Benefits applies as one of two effects (Advantage on saves
 * against Poisoned and Frightened for 1 hour, or 24 hours at 6 charges). The cures, the Exhaustion and
 * the 2d10 Hit Point maximum are by hand.
 */
export default class BandOfFruitfulness extends DDBEnricherData {

  static BENEFITS = "Feast Benefits";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Feast",
      activationType: "action",
      activationCondition: "Speak the command word and spend 1 to 6 charges: the bangle becomes a table of food. A creature that feasts for the whole duration gains the benefits",
      overrideActivation: true,
      targetType: "creature",
      targetCount: 5,
      noTemplate: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "6",
      data: {
        range: { value: "5", units: "ft", special: "", override: true },
        duration: specialDuration("10 minutes per charge spent"),
        // the feast heals 5d8 whatever it cost
        healing: DDBEnricherData.basicDamagePart({ number: 5, denomination: 8, types: ["healing"], scalingMode: "none" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const benefits = itemFeature(BandOfFruitfulness.BENEFITS, {
      condition: "A feast of 2 or more charges, feasted on for its whole duration: pick the 24-hour effect for a 6-charge feast",
      targetCreature: true,
      targetCount: "5",
      range: { value: "5", units: "ft" },
      effects: true,
    });
    // one of the two durations applies: midi would apply both without the choice
    foundry.utils.setProperty(benefits, "overrides.data.midiProperties", { chooseEffects: true });
    return [benefits];
  }

  override get effects(): IDDBEffectHint[] {
    const benefit = (hours: number): IDDBEffectHint => ({
      name: `Band of Fruitfulness: Feast (${hours} ${hours === 1 ? "Hour" : "Hours"})`,
      activityMatch: BandOfFruitfulness.BENEFITS,
      ac5eChanges: [
        DDBEnricherData.ChangeHelper.ac5eChange("riderStatuses.poisoned || riderStatuses.frightened", 20, "flags.automated-conditions-5e.save.advantage"),
      ],
      options: {
        transfer: false,
        durationSeconds: hours * 3600,
        description: "Advantage on saving throws to resist being Poisoned or Frightened. 3 or more charges: cured of all diseases and poisons. 4 or more: one level of Exhaustion removed (two at 6 charges). 5 or more: your Hit Point maximum increases by [[/roll 2d10]] for the duration, and you gain that many Hit Points.",
      },
    });
    return [benefit(1), benefit(24)];
  }

}
