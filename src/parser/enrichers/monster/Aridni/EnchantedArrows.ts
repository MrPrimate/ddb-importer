import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { bonusActivation, selfRange, selfTarget } from "../../data/ActivityShapes";

/**
 * Enchanted Arrows: the bonus action enchants an arrow, and the Wisdom save comes with the next
 * Pixie Bow hit before the start of the aridni's next turn, so the enchanting is a utility and the
 * save a special activation. A failure brings one of four effects, the aridni's pick: the parser
 * read only Confusion's lost reactions, so each option is its own effect (apply one). Acting at
 * random, fleeing the aridni and waking a sleeper are by hand; Laughter's prone outlasts the
 * effect, so it is applied by hand too.
 */
export default class EnchantedArrows extends _MonsterFeatureSupport {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Enchanted Arrow Hit",
      primaryOnly: true,
      noConsumeTargets: true,
      activationType: "special",
      activationCondition: "The first Pixie Bow hit after enchanting the arrow, before the start of the aridni's next turn",
      // one option applies: Midi prompts rather than applying all four
      data: { midiProperties: { chooseEffects: true } },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      this.extra("Enchant Arrow", "ddbEnchantArrow0", "utility", {
        activationOverride: bonusActivation(),
        targetOverride: selfTarget(),
        rangeOverride: selfRange(),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const C = _MonsterFeatureSupport.ChangeHelper;
    const save = { activityMatch: "Enchanted Arrow Hit" };
    return [
      {
        ...save,
        name: "Enchanted Arrows: Confusion",
        options: { expiry: "targetEnd", description: "Can't take reactions and acts randomly, as if it had failed the saving throw against the confusion spell." },
        midiChanges: [C.midiNoReactionsChange()],
        ac5eChanges: [C.ac5eNoReactionsChange()],
      },
      {
        ...save,
        name: "Enchanted Arrows: Fear",
        statuses: ["Frightened"],
        options: { expiry: "targetEnd", description: "Must spend its next turn moving away from the aridni by the safest available route." },
      },
      {
        ...save,
        name: "Enchanted Arrows: Laughter",
        statuses: ["Incapacitated"],
        options: { expiry: "targetEnd", description: "Falls prone and is incapacitated with laughter." },
      },
      {
        ...save,
        name: "Enchanted Arrows: Sleep",
        statuses: ["Unconscious"],
        options: {
          durationSeconds: 60,
          description: "Wakes up if it takes damage or if another creature takes an action to shake it awake.",
        },
      },
    ];
  }

}
