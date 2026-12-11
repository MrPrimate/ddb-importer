import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * The touched creature regains 5 Hit Points at the start of each of its turns while it has at least
 * 1, the slot-free Turn Start Healing (and a midi OverTime that applies only above 0 Hit Points), and automatically succeeds on Death
 * Saving Throws (AC5e's death save success; otherwise text). Acid or Fire damage stops the next
 * turn's healing, by hand.
 */
export default class TrollbloodInfusion extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Turn Start Healing",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "At the start of each of the target's turns, if it has at least 1 Hit Point and took no Acid or Fire damage since its last turn",
        }),
        build: {
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "5", type: "healing", scalingMode: "none", scalingNumber: null }),
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Trollblood Infusion",
        activityMatch: "Cast",
        options: {
          description: "You regain 5 Hit Points at the start of each of your turns if you have at least 1 Hit Point, and you automatically succeed on Death Saving Throws. If you take Acid or Fire damage, you don't regain Hit Points at the start of your next turn.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.death.success"),
        ],
        midiChanges: [
          DDBEnricherData.ChangeHelper.overrideChange(
            `turn=start,label=${this.data.name} (Start of Turn),damageRoll=5,damageType=healing,applyCondition=@attributes.hp.value > 0,killAnim=true`,
            20,
            "flags.midi-qol.OverTime",
          ),
        ],
      },
    ];
  }

}
