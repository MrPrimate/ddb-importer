import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Headdress of the Serpent King (The Griffon's Saddlebag: Book Two): poison damage you take is
 * reduced by your Constitution modifier (dnd5e damage modification), snakes of CR 1/4 or lower are
 * indifferent to you, and an action casts animal messenger (DDB's cast) at snakes only. The curse
 * is a hiss.
 */
export default class HeaddressOfTheSerpentKing extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Headdress of the Serpent King",
        options: {
          description: "Poison damage you take is reduced by your Constitution modifier. Ordinary snakes and snakes of challenge rating 1/4 or lower are indifferent toward you unless you threaten or harm them.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("-@abilities.con.mod", 20, "system.traits.dm.amount.poison"),
        ],
      },
    ];
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Serpent Indifference",
      activationType: "special",
      activationCondition: "Ordinary snakes and snakes with a challenge rating of 1/4 or lower are indifferent toward you and won't attack you unless you threaten or harm them",
      overrideActivation: true,
      noConsumeTargets: true,
      targetSelf: true,
      rangeSelf: true,
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Animal Messenger": { activation: actionActivation("Can only target snakes") },
    });
  }

}
