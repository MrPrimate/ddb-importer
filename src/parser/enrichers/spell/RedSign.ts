import DDBEnricherData from "../data/DDBEnricherData";
import { castPlacer, emanation, ongoingTrigger } from "./_SpellRegions";

const SIGN_DAMAGE = "Sign Damage";

/**
 * Nothing is rolled as the spell is cast: DDB rolled the necrotic damage on the cast. The cast
 * places a 30-foot emanation on the caster, and at the end of each of the caster's turns it fires
 * the slot-free Sign Damage (5d8 Necrotic, no save) at every creature inside, the caster included.
 * Only creatures that can see the caster are harmed, and the damage can't break the caster's
 * Concentration; both are left to the table.
 */
export default class RedSign extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return castPlacer([
      DDBEnricherData.BehaviorHelper.activity({
        ownerTurn: true,
        events: ["tokenTurnEnd"],
        activityName: SIGN_DAMAGE,
      }),
    ], { target: emanation("30") });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ongoingTrigger({
        name: SIGN_DAMAGE,
        condition: "The end of each of your turns: each creature within 30 feet of you that can see you, including you",
        noSave: true,
      }),
    ];
  }

}
