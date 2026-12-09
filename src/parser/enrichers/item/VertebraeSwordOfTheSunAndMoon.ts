import VertebraeSword from "./VertebraeSword";
import WeaponOfTheSunAndMoon from "./WeaponOfTheSunAndMoon";

/**
 * Vertebrae Sword of the Sun and Moon (Obojima: Tales from the Tall Grass): a Weapon of the Sun and
 * Moon made from a Vertebrae Sword, so it keeps the 5 Rakes beside the family's properties and
 * Eclipse Powers. The Eclipse casts make the item parse move every other activity's item-use spend
 * onto a dawn use of its own, so Rake is put back on the sword's 5 uses.
 */
export default class VertebraeSwordOfTheSunAndMoon extends VertebraeSword {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [...super.additionalActivities, ...WeaponOfTheSunAndMoon.properties(this)];
  }

  override get override(): IDDBOverrideData {
    return { ...super.override, ...WeaponOfTheSunAndMoon.OVERRIDE };
  }

  override async cleanup(): Promise<void> {
    WeaponOfTheSunAndMoon.eclipseCasts(this.data);
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    const rake = Object.values(activities).find((activity) => activity.name === VertebraeSword.RAKE);
    if (!rake) return;
    rake.uses = { spent: 0, max: "", recovery: [] };
    foundry.utils.setProperty(rake, "consumption.targets", [
      { type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
    ]);
  }

}
