import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave } from "../data/ActivityShapes";

/**
 * No save on the cast: creatures of the caster's choice in the sphere (not deafened, and able to be
 * charmed) are enraptured, automatically failing Investigation, Insight and Perception checks
 * (midi/AC5e fail flags), with those passive scores at 0. DDB's save was for pulling away, which a
 * listener may try at the cost of falling Unconscious for 1 minute on a failure, a slot-free save.
 */
export default class LeilochsInterminableYarn extends DDBEnricherData {

  static SKILLS = ["inv", "ins", "prc"];

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Pull Away",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A listener chooses to pull away from the story",
        }),
        build: {
          generateSave: true,
          generateDamage: false,
          saveOverride: activitySave({ ability: ["wis"], calculation: "spellcasting" }),
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Leiloch's Interminable Yarn: Enraptured",
        activityMatch: "Cast",
        options: {
          durationSeconds: 600,
          description: "Enraptured by the story: you automatically fail Intelligence (Investigation) and Wisdom (Insight and Perception) checks, and your passive scores in those skills are 0. You can try to pull away, falling Unconscious for 1 minute if you fail a Wisdom saving throw.",
        },
        midiChanges: LeilochsInterminableYarn.SKILLS.map((skill) =>
          DDBEnricherData.ChangeHelper.overrideChange("1", 20, `flags.midi-qol.fail.skill.${skill}`),
        ),
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "skill.inv || skill.ins || skill.prc; description=Enraptured by Leiloch's Interminable Yarn",
            20,
            "flags.automated-conditions-5e.check.fail",
          ),
        ],
      },
      {
        name: "Leiloch's Interminable Yarn: Unconscious",
        activityMatch: "Pull Away",
        statuses: ["Unconscious"],
        options: {
          durationSeconds: 60,
        },
      },
    ];
  }

}
