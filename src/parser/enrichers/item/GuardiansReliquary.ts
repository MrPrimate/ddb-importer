import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails, setItemCastManualUse } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Guardian's Reliquary (The Griffon's Saddlebag: Book Two): a prosthetic arm giving +3 to saving
 * throws while attached (DDB's effect). A bonus action touch transfers the bonus to another creature
 * for 1 minute, until it dies or you take it back as a bonus action (an applied effect; disable your
 * own while it is away). Its 10 charges, all back at dawn, cast greater restoration (5), lesser
 * restoration (2), protection from evil and good (1), remove curse (3) or warding bond (2) (DDB's
 * casts). Final Sacrifice: an action casts mass heal or true resurrection, destroying the saint's
 * bones; the prosthetic then loses its properties. DDB charges these 1 charge each: each cast gets
 * a single use of its own that nothing restores instead. dnd5e cannot spend another activity's uses,
 * so casting one leaves the other to mark spent by hand.
 */
export default class GuardiansReliquary extends DDBEnricherData {

  static TRANSFER = "Transfer the Blessing";
  static SACRIFICE = ["Mass Heal", "True Resurrection"];

  override get activity(): IDDBActivityData {
    return {
      name: GuardiansReliquary.TRANSFER,
      activationType: "bonus",
      activationCondition: "Touch a creature: the +3 bonus to saving throws leaves you for it, for 1 minute, until it dies, or until you use a bonus action to return it to yourself (disable your own bonus while it is away)",
      overrideActivation: true,
      noConsumeTargets: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Guardian's Reliquary: Saint's Protection",
        activityMatch: GuardiansReliquary.TRANSFER,
        changes: DICTIONARY.actor.abilities.map((ability) =>
          DDBEnricherData.ChangeHelper.unsignedAddChange("3", 20, `system.abilities.${ability.value}.save.roll.bonus`),
        ),
        options: {
          transfer: false,
          durationSeconds: 60,
          expiry: null,
          description: "+3 bonus to saving throws, transferred from the Guardian's Reliquary, for 1 minute, until this creature dies, or until the reliquary's wearer takes it back.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    setItemCastManualUse(this.data, GuardiansReliquary.SACRIFICE);
    setItemCastDetails(this.data, Object.fromEntries(GuardiansReliquary.SACRIFICE.map((spell) => [spell, {
      activation: actionActivation("Final Sacrifice: cast either mass heal or true resurrection, once (then mark the other spell's use spent). The bones inside are destroyed and the prosthetic loses all its properties, remaining only a capable prosthetic that no longer requires attunement"),
    }])));
  }

}
