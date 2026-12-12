import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, removeItemCasts, removeItemSpellListEntries } from "./_ItemActivities";
import { actionActivation, activityDuration, activityTransform, limitedUses, transformProfile, transformSettings } from "../data/ActivityShapes";

/**
 * Moonstone Bracers (The Griffon's Saddlebag: Book Two): immunity to the moonbeam spell's damage and
 * resistance to silvered weapons' nonmagical damage (both left to the GM: dnd5e's damage traits can
 * neither single out a spell nor match only silvered weapons). In dim light or darkness an action
 * casts polymorph on yourself, into a wolf only, keeping your Intelligence, Wisdom and Charisma
 * scores (Wolf Form, a transform with the 2014 Wolf in place of DDB's polymorph cast), once per dusk.
 */
export default class MoonstoneBracers extends DDBEnricherData {

  // the 2014 Wolf
  static WOLF = "Wolf#17062";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Wolf Form", DDBEnricherData.ACTIVITY_TYPES.TRANSFORM, {
        addActivityConsume: true,
        noConsumeTargets: false,
        data: {
          uses: limitedUses({ max: "1", period: "dusk" }),
          duration: activityDuration({ units: "hour", value: "1", concentration: true }),
          transform: activityTransform({ customize: true, mode: "", preset: "polymorph" }),
          settings: transformSettings({
            effects: ["origin", "otherOrigin", "spell"],
            keep: ["bio", "type", "hp", "mental"],
            tempFormula: "@source.attributes.hp.max",
            preset: "polymorph",
            transformTokens: true,
          }),
          profiles: [transformProfile({
            cr: "",
            minLevel: null,
            maxLevel: null,
            movement: [],
            name: MoonstoneBracers.WOLF,
            sizes: [],
            types: [],
            uuid: "",
          })],
        } as Partial<I5eActivity>,
      }, {
        activationOverride: actionActivation("While wearing the bracers in dim light or darkness: cast polymorph on yourself, transforming into a wolf. You keep your Intelligence, Wisdom, and Charisma scores"),
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    removeItemCasts(this.data as { system?: { activities?: Record<string, I5eActivity> } }, ["Polymorph"]);
    removeItemSpellListEntries(this, ["Polymorph"]);
  }

}
