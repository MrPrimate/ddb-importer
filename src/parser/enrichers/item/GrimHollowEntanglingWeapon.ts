import DDBEnricherData from "../data/DDBEnricherData";
import GrimHollowWeaponProperties from "./_GrimHollowWeaponProperties";

/**
 * Grim Hollow: Player's Guide weapons with the Entangling mastery (Catchpole, Fighting Chain, Hook
 * and Sickle, Gladiator Net; they route here by record name). DDB's parse already offers the
 * mastery's save and Grappled effect, as an action named "Save": it becomes Entangle, a Bonus Action
 * after a hit with the Attack action that lasts until the target escapes or the weapon is released,
 * and the target's escape check is added, Strength (Athletics) or Dexterity (Acrobatics) at the
 * escaping creature's choice.
 */
export default class GrimHollowEntanglingWeapon extends DDBEnricherData {

  static ENTANGLE = GrimHollowWeaponProperties.ENTANGLE;

  static ESCAPE = GrimHollowWeaponProperties.ESCAPE;

  static CONDITION = GrimHollowWeaponProperties.ENTANGLE_CONDITION;

  // the escape check would otherwise suppress the description-derived save that becomes Entangle
  override get keepParsedActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [GrimHollowWeaponProperties.escapeCheck()];
  }

  override async cleanup(): Promise<void> {
    const activities = Object.values(this.data.system.activities ?? {}) as I5eActivity[];
    GrimHollowWeaponProperties.fixEscape(activities);
    const save = activities.find((activity) => activity.type === "save");
    if (!save) return;
    save.name = GrimHollowEntanglingWeapon.ENTANGLE;
    save.activation = { type: "bonus", value: 1, condition: GrimHollowEntanglingWeapon.CONDITION, override: true };
    save.range = { value: null, units: "spec", special: "The creature hit", override: true } as I5eActivity["range"];
    save.target = {
      override: true,
      prompt: true,
      affects: { count: "1", type: "creature", choice: false, special: "" },
      template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
    } as I5eActivity["target"];
    // the grapple has no counted duration; without one dnd5e stamps nothing useful on it
    save.duration = { value: "", units: "spec", special: "Until it escapes or you release the weapon", override: true } as I5eActivity["duration"];
  }

}
