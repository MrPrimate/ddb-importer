import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import { itemCheck, itemProperty } from "./_ItemActivities";
import { checkPatch, specialDuration } from "../data/ActivityShapes";

/**
 * Grim Hollow's own weapon properties, shared by the base weapons (Grim Hollow: Player's Guide) and
 * the magic families built on them (Lycan, Tormach's Blessed, Grim Hollow Campaign Guide). A family
 * record's text describes only its magic, so the property is read from DDB's property list.
 */
// abstract keeps the barrel builder from exporting it as an enricher
export default abstract class GrimHollowWeaponProperties {

  static ENTANGLE = "Entangle";

  static ESCAPE = "Escape the Weapon";

  static ENTANGLE_CONDITION = "After you hit with the weapon as part of the Attack action on your turn, if you can use its Entangling mastery property. A Huge or larger target succeeds automatically";

  static CUMBERSOME_CONDITION = "Cumbersome (with the Advanced Weapon Proficiency feat): Strength for the attack and damage rolls; without the feat, switch the attack ability to Dexterity";

  /** Whether DDB lists the property ("Entangling", "Cumbersome") on the record. */
  static hasProperty(enricher: DDBEnricherData, property: string): boolean {
    const definition = (enricher.ddbParser as DDBItem | undefined)?.ddbDefinition;
    return (definition?.properties ?? []).some((candidate) => candidate.name === property);
  }

  /** The target's escape check: Strength (Athletics) or Dexterity (Acrobatics), fixed in `fixEscape`. */
  static escapeCheck(): IDDBAdditionalActivity {
    return itemCheck(GrimHollowWeaponProperties.ESCAPE, {
      ability: "str",
      skill: "ath",
      dc: "10 + @prof",
      condition: "The entangled creature, as an action: a Strength (Athletics) or Dexterity (Acrobatics) check",
    });
  }

  /**
   * Entangle as a new save, for a record whose own text does not describe the property (the base
   * weapons' parse builds it from their text): a Dexterity save at 10 + Proficiency Bonus, Grappled
   * on a failure, linked to the `entangledEffect` hint.
   */
  static entangleActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(GrimHollowWeaponProperties.ENTANGLE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], dc: "10 + @prof" },
        activationType: "bonus",
        condition: GrimHollowWeaponProperties.ENTANGLE_CONDITION,
        range: { value: null, units: "spec", special: "The creature hit" },
        data: {
          duration: specialDuration("Until it escapes or you release the weapon"),
        } as Partial<I5eActivity>,
      }),
      GrimHollowWeaponProperties.escapeCheck(),
    ];
  }

  static entangledEffect(): IDDBEffectHint {
    return {
      name: "Entangled",
      activityMatch: GrimHollowWeaponProperties.ENTANGLE,
      statuses: ["Grappled"],
      options: { transfer: false, durationSeconds: null, description: "Grappled by the weapon until it escapes or the wielder releases the weapon." },
    };
  }

  /** dnd5e rolls each associated skill with its own ability when the check names none. */
  static fixEscape(activities: I5eActivity[]): void {
    const escape = activities.find((activity) => activity.name === GrimHollowWeaponProperties.ESCAPE);
    if (escape) foundry.utils.mergeObject(escape, { check: checkPatch({ ability: "", associated: ["ath", "acr"] }) });
  }

  /** Cumbersome attacks and damage use Strength; the condition tells a wielder without the feat to switch back. */
  static applyCumbersome(activities: I5eActivity[]): void {
    for (const activity of activities) {
      if (activity.type !== "attack") continue;
      foundry.utils.setProperty(activity, "attack.ability", "str");
      const condition = activity.activation?.condition ? `${activity.activation.condition}. ` : "";
      foundry.utils.setProperty(activity, "activation.condition", `${condition}${GrimHollowWeaponProperties.CUMBERSOME_CONDITION}`);
      foundry.utils.setProperty(activity, "activation.override", true);
    }
  }

}
