import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Brand of Tyranny (Frontiers of Eberron: Quickstone): DDB's +1 spell attack and save DC and its
 * DC 15 Charisma save at touch stand. A creature that fails is branded until the next dawn (or
 * Remove Curse or Greater Restoration): it subtracts 1d4 from its attack rolls, and from saves
 * against being Frightened, an AC5e opt-in on its saves (described without AC5e).
 */
export default class BrandOfTyranny extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Brand",
      data: { duration: specialDuration("Until the next dawn") } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Branded by Tol Kharash",
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "Whenever the branded creature makes an attack roll or a saving throw against being Frightened, it subtracts 1d4 from the roll. Lasts until the next dawn, or until removed by Remove Curse or Greater Restoration.",
      },
      changes: ["mwak", "rwak", "msak", "rsak"].map((type) => helper.unsignedAddChange("-1d4", 20, `system.rolls.attack.${type}.bonus`)),
      ac5eChanges: [
        helper.ac5eChange("bonus=-1d4; optin; name=Branded by Tol Kharash; description=A save against being Frightened", 20, "flags.automated-conditions-5e.save.bonus"),
      ],
    }];
  }

}
