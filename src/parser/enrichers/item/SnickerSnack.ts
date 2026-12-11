import VorpalSword from "./VorpalSword";
import { attackPatch } from "../data/ActivityShapes";

/**
 * Snicker-Snack (The Wild Beyond the Witchlight), a sentient +3 vorpal greatsword: it ignores
 * resistance to slashing damage (the Vorpal Sword enricher), grants greatsword proficiency (DDB's
 * modifier), and while attuned you can use Charisma instead of Strength for its attack and damage,
 * a second attack rather than an override of the weapon's own. The beheading on a 20 is text, its extra
 * damage as on the Vorpal Sword; the sentience and fickle attunement are text.
 */
export default class SnickerSnack extends VorpalSword {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...super.additionalActivities,
      {
        duplicate: true,
        overrides: {
          name: "Attack (Charisma)",
          // only while attuned, as the text says; dnd5e hides it until then
          requireMagic: true,
          data: { attack: attackPatch({ ability: "cha" }) },
        },
      },
    ];
  }

}
