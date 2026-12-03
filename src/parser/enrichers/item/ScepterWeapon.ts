import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, weaponRange } from "./_ItemActivities";

/**
 * Scepter Weapon (Book of Ebon Tides), every weapon record: a bonus action command word lights a harsh
 * purple light, giving Advantage on Intimidation checks against beasts, dragons, fey, giants, humanoids
 * and monstrosities (an AC5e opt-in on the light's effect). While it shines, a foe or object you strike
 * glows with dim light in a 10-foot radius, attacks against it have Advantage if the attacker can see
 * it (AC5e), and it can't benefit from being invisible. The unmunched "Scepter Weapon" root is left
 * alone.
 */
export default class ScepterWeapon extends DDBEnricherData {

  static LIGHT = "Purple Light";

  static MARK = "Glowing Mark";

  get isRoot(): boolean {
    return String(foundry.utils.getProperty(this.ddbParser, "ddbName") ?? "") === "Scepter Weapon";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isRoot) return [];
    const features = [
      itemFeature(ScepterWeapon.LIGHT, {
        activationType: "bonus",
        condition: "Speak the command word to light or douse the harsh purple light",
        duration: { value: "", units: "spec", special: "Until you speak the command word again" },
        effects: true,
      }),
      itemFeature(ScepterWeapon.MARK, {
        condition: "While the purple light shines, when you strike a foe or object with the weapon",
        targetCreature: true,
        // a thrown light hammer strikes at its throwing range
        range: weaponRange(this),
        duration: { value: "", units: "spec", special: "While the purple light shines" },
        effects: true,
      }),
    ];
    // "a foe or object"
    foundry.utils.setProperty(features[1], "build.targetOverride.affects.type", "creatureOrObject");
    for (const feature of features) foundry.utils.setProperty(feature, "overrides.data.visibility.requireMagic", true);
    return features;
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isRoot) return [];
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Scepter Weapon: Purple Light",
        activityMatch: ScepterWeapon.LIGHT,
        options: {
          transfer: false,
          description: "Advantage on Charisma (Intimidation) checks made to interact with beasts, dragons, fey, giants, humanoids, and monstrosities.",
        },
        ac5eChanges: [
          helper.ac5eChange("optin; skill.itm; name=Scepter Weapon; description=Intimidation check against a beast, dragon, fey, giant, humanoid, or monstrosity", 20, "flags.automated-conditions-5e.skill.advantage"),
        ],
      },
      {
        name: "Scepter Weapon: Glowing Mark",
        activityMatch: ScepterWeapon.MARK,
        options: {
          transfer: false,
          description: "Sheds dim light in a 10-foot radius. Attack rolls against it have Advantage if the attacker can see it, and it can't benefit from being invisible.",
        },
        tokenChanges: [helper.upgradeChange("10", 20, "token.light.dim")],
        // on a grants flag the attacker is the rolling actor, so canSee is "the attacker can see it"
        ac5eChanges: [helper.ac5eChange("canSee", 20, "flags.automated-conditions-5e.grants.attack.advantage")],
      },
    ];
  }

}
