import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Only Members Jacket (Obojima: Tales from the Tall Grass): while wearing it you can use an action to
 * take on the illusory disguise of the humanoid its enchanter chose, belongings included, until you
 * take the jacket off; a creature sees through it with an action and a DC 14 Intelligence
 * (Investigation) check. Disguise applies an effect on you that says so (the parse targeted a
 * creature).
 */
export default class OnlyMembersJacket extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Disguise",
      activationType: "action",
      activationCondition: "While wearing the jacket",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("Until you take the jacket off"),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Only Members Jacket: Disguise",
        options: {
          transfer: false,
          description: "You, your clothing, armor, weapons and belongings look like the humanoid the jacket's enchanter chose. A creature can use its action to inspect you and see through the disguise with a DC 14 Intelligence (Investigation) check. It lasts until you take the jacket off: delete this effect then.",
        },
      },
    ];
  }

}
