import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Dancing Feet (Obojima: Tales from the Tall Grass): until you dismiss it as an action, your walking
 * speed is 10 feet higher, Charisma (Performance) checks that involve dancing get +5, and you are
 * proficient in Dexterity saving throws. DDB's effect lacked the save proficiency and applied the +5
 * to every Performance check; the +5 is an AC5e opt-in on dancing checks, or without AC5e a
 * situational bonus to add by hand (the potion is gone, so there is no item to hold a toggle).
 */
export default class DancingFeet extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("Until you dismiss it as an action"),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "Your walking speed increases by 10 feet, you are proficient in Dexterity saving throws, and Charisma (Performance) checks that involve dancing get a +5 bonus. Dismiss it as an action (delete this effect).";
    const changes = [
      helper.unsignedAddChange("10", 20, "system.attributes.movement.speeds.walk"),
      helper.upgradeChange("1", 20, "system.abilities.dex.proficient"),
    ];
    return [
      {
        name: "Dancing Feet",
        changes,
        ac5eChanges: [helper.ac5eChange("bonus=5; optin; skill.prf; name=Dancing Feet; description=A Performance check that involves dancing", 20, "flags.automated-conditions-5e.skill.bonus")],
        options: { transfer: false, durationSeconds: null, description },
      },
    ];
  }

}
