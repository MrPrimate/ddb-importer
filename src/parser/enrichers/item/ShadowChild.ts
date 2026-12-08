import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast } from "./_ItemActivities";

/**
 * Shadow Child (Obojima: Tales from the Tall Grass): an apparition of a young girl emerges from you,
 * seen only by you and unable to speak, and functions as the Unseen Servant spell for 1 hour. Drinking
 * is the Unseen Servant cast, spending the potion (the parse had a touch-range utility), with a Cast
 * Unseen Servant utility in its place when the spell is missing from the compendium.
 */
export default class ShadowChild extends DDBEnricherData {

  static SPELL = "Unseen Servant";

  static CONDITION = "Drink the potion: only you can see the servant, a young girl with onyx skin and hair, and it can't speak";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const cast = itemCast(ShadowChild.SPELL, { charges: 1 });
    return [
      {
        ...cast,
        overrides: {
          ...cast.overrides,
          data: { activation: { type: "bonus", value: 1, condition: ShadowChild.CONDITION, override: true } },
        },
      },
      ...castFallbacks([{ spell: ShadowChild.SPELL, charges: 1, activationType: "bonus", condition: ShadowChild.CONDITION }]),
    ];
  }

  override async cleanup(): Promise<void> {
    dropCastFallbacks(this, [ShadowChild.SPELL]);
  }

}
