import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, optinCheckAdvantage } from "./_ItemActivities";
import { activityTemplate, selfRange } from "../data/ActivityShapes";

/**
 * Felling Greataxe (The Griffon's Saddlebag: Book Two): once per dawn an action and the command word
 * fell a spectral tree in a 60-foot line 5 feet wide: DC 13 Dexterity save, 3d6 bludgeoning and
 * Prone on a failure, half and not Prone on a success. Advantage on checks to cut down a tree with
 * the axe (an AC5e opt-in, or a disabled effect without AC5e).
 */
export default class FellingGreataxe extends WeaponProperties {

  static TREE = "Fell a Spectral Tree";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(FellingGreataxe.TREE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        condition: "Speak the command word and swing the axe: a spectral tree falls in the line, then vanishes",
        save: { ability: ["dex"], dc: "13" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["bludgeoning"] })],
        onSave: "half",
        template: activityTemplate({ type: "line", size: "60", width: "5" }),
        range: selfRange(),
        charges: "1",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Prone",
        statuses: ["Prone"],
        activityMatch: FellingGreataxe.TREE,
        options: { transfer: false, durationSeconds: null },
      },
      ...optinCheckAdvantage(
        "Felling Greataxe: Tree Felling",
        DICTIONARY.actor.abilities.map((ability) => ability.value),
        "Check to cut down a tree, chopping it with the axe",
        "Advantage on ability checks you make to cut down a tree when you're using the axe to chop it down.",
      ),
    ];
  }

}
