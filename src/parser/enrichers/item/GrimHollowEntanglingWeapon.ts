import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";

/**
 * Grim Hollow: Player's Guide weapons with the Entangling mastery (Catchpole, Fighting Chain, Hook
 * and Sickle, Gladiator Net; they route here by record name). DDB's parse already offers the
 * mastery's save and Grappled effect, as an action named "Save": it becomes Entangle, a Bonus Action
 * after a hit with the Attack action that lasts until the target escapes or the weapon is released,
 * and the target's escape check is added, Strength (Athletics) or Dexterity (Acrobatics) at the
 * escaping creature's choice.
 */
export default class GrimHollowEntanglingWeapon extends DDBEnricherData {

  static ENTANGLE = "Entangle";

  static ESCAPE = "Escape the Weapon";

  static CONDITION = "After you hit with the weapon as part of the Attack action on your turn, if you can use its Entangling mastery property. A Huge or larger target succeeds automatically";

  // the escape check would otherwise suppress the description-derived save that becomes Entangle
  override get keepParsedActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck(GrimHollowEntanglingWeapon.ESCAPE, {
        ability: "str",
        skill: "ath",
        dc: "10 + @prof",
        condition: "The entangled creature, as an action: a Strength (Athletics) or Dexterity (Acrobatics) check",
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    const activities = Object.values(this.data.system.activities ?? {}) as I5eActivity[];
    const escape = activities.find((activity) => activity.name === GrimHollowEntanglingWeapon.ESCAPE);
    // no fixed ability: dnd5e rolls each associated skill with its own ability
    if (escape) foundry.utils.mergeObject(escape, { check: { ability: "", associated: ["ath", "acr"] } });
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
